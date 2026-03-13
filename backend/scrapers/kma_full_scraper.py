#!/usr/bin/env python3
"""
KMA Full Scraper - Sequential eduidx scanning
Scans ALL eduidx values in range to ensure 100% coverage.
Existing scraper missed ~80% of events due to listing pagination issues.

Usage:
  py kma_full_scraper.py                    # Scan all years (2016-2026)
  py kma_full_scraper.py 2022              # Single year
  py kma_full_scraper.py 2021 2023         # Year range
  py kma_full_scraper.py --resume          # Resume from last checkpoint
"""

import requests
from bs4 import BeautifulSoup
import json
import re
import time
import os
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8',
}

DETAIL_URL = "https://edu.kma.org/edu/schedule_view"
DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
CHECKPOINT_FILE = os.path.join(DATA_DIR, "_scrape_checkpoint.json")

# Known eduidx ranges per year (from existing data + buffer)
# We'll scan wider ranges to catch everything
YEAR_RANGES = {
    2016: (60000, 101000),
    2017: (60000, 102000),
    2018: (69000, 108000),
    2019: (105000, 118000),
    2020: (107000, 119000),
    2021: (114000, 122000),
    2022: (119000, 131000),
    2023: (128000, 136000),
    2024: (133000, 141000),
    2025: (138000, 144000),
    2026: (140000, 145000),
}

# Consolidated range: just scan 60000 to 145000
GLOBAL_MIN = 60000
GLOBAL_MAX = 145000


def fetch_event_detail(eduidx):
    """Fetch and parse a single event detail page"""
    try:
        resp = requests.get(f"{DETAIL_URL}?eduidx={eduidx}", headers=HEADERS, timeout=10)
        if resp.status_code != 200:
            return None
    except Exception:
        return None

    soup = BeautifulSoup(resp.text, 'lxml')

    # Check if page has content (some eduidx don't exist)
    tables = soup.find_all('table')
    if not tables:
        return None

    detail = {}

    # Table 0: Meta info
    if len(tables) >= 1:
        for row in tables[0].find_all('tr'):
            cells = row.find_all(['th', 'td'])
            for i in range(0, len(cells) - 1, 2):
                key = cells[i].get_text(strip=True)
                val = cells[i + 1].get_text(strip=True)
                if key and val:
                    detail[key] = val

    # No title = invalid page
    if not detail.get('교육명'):
        return None

    # Table 1: Credit info
    if len(tables) >= 2:
        for row in tables[1].find_all('tr'):
            cells = row.find_all(['th', 'td'])
            for i in range(0, len(cells) - 1, 2):
                key = cells[i].get_text(strip=True)
                val = cells[i + 1].get_text(strip=True)
                if key and val:
                    detail[key] = val

    event = {
        'eduidx': str(eduidx),
        'organization': detail.get('기관명', ''),
        'organizer': detail.get('주관', ''),
        'date': detail.get('교육일자', ''),
        'edu_code': detail.get('교육코드', ''),
        'title': detail.get('교육명', ''),
        'keywords': detail.get('키워드', ''),
        'region': detail.get('지역', ''),
        'venue': detail.get('장소', ''),
        'edu_category': detail.get('교육종류(임상의학)', ''),
        'edu_category_basic': detail.get('교육종류(기초의학)', ''),
        'edu_category_social': detail.get('교육종류(인문사회의학)', ''),
        'edu_category_policy': detail.get('교육종류(의료정책)', ''),
        'expected_attendees': detail.get('참가예상인원', ''),
        'fee': detail.get('수강료', ''),
        'total_hours': detail.get('교육시간', ''),
        'credit': detail.get('승인평점', ''),
        'note': detail.get('비고', ''),
        'edu_url': detail.get('교육 URL', ''),
    }

    # Parse numbers
    att_match = re.search(r'(\d[\d,]*)', event['expected_attendees'])
    event['expected_attendees_num'] = int(att_match.group(1).replace(',', '')) if att_match else 0
    credit_match = re.search(r'(\d+)', event['credit'])
    event['credit_num'] = int(credit_match.group(1)) if credit_match else 0

    # Table 2: Sessions/Speakers
    sessions = []
    if len(tables) >= 3:
        rows = tables[2].find_all('tr')
        header_found = False
        for row in rows:
            cells = row.find_all(['th', 'td'])
            texts = [c.get_text(strip=True) for c in cells]
            if not header_found:
                header_found = True
                continue
            if len(texts) >= 6:
                sess = {
                    'type': texts[0],
                    'date': texts[1],
                    'time': texts[2],
                    'title': texts[3],
                    'speaker': texts[4],
                    'affiliation': texts[5],
                }
                if sess['type'] in ('교육시간', '토론') and sess['speaker'] and sess['speaker'] != '-':
                    sessions.append(sess)

    event['sessions'] = sessions
    event['session_count'] = len(sessions)

    return event


def get_year_from_event(event):
    """Extract year from event date"""
    date = event.get('date', '')
    m = re.match(r'(\d{4})', date)
    return int(m.group(1)) if m else None


def load_checkpoint():
    """Load last checkpoint"""
    if os.path.exists(CHECKPOINT_FILE):
        with open(CHECKPOINT_FILE, 'r') as f:
            return json.load(f)
    return None


def save_checkpoint(eduidx, events_by_year):
    """Save checkpoint for resume"""
    counts = {str(y): len(evts) for y, evts in events_by_year.items()}
    with open(CHECKPOINT_FILE, 'w') as f:
        json.dump({'last_eduidx': eduidx, 'counts': counts}, f)


def save_year_data(year, events):
    """Save data for a single year"""
    path = os.path.join(DATA_DIR, f"kma_details_{year}_full.json")
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(events, f, ensure_ascii=False, indent=2)
    return path


def scan_range(start_idx, end_idx, target_years=None, resume_from=None, workers=15):
    """Scan eduidx range with concurrent requests"""
    os.makedirs(DATA_DIR, exist_ok=True)

    events_by_year = {}
    # Load existing _full files if resuming
    if resume_from:
        for y in range(2016, 2027):
            path = os.path.join(DATA_DIR, f"kma_details_{y}_full.json")
            if os.path.exists(path):
                with open(path, 'r', encoding='utf-8') as f:
                    events_by_year[y] = json.load(f)
                print(f"  Loaded {y}: {len(events_by_year[y])} existing events")

    total = end_idx - start_idx + 1
    found = sum(len(v) for v in events_by_year.values())
    not_found = 0
    consecutive_empty = 0
    batch_size = 50

    actual_start = resume_from if resume_from else start_idx
    print(f"\nScanning eduidx {actual_start} -> {end_idx} ({end_idx - actual_start + 1} IDs)")
    print(f"Workers: {workers}, batch size: {batch_size}")
    print(f"Already found: {found} events\n")

    for batch_start in range(actual_start, end_idx + 1, batch_size):
        batch_end = min(batch_start + batch_size, end_idx + 1)
        batch_ids = list(range(batch_start, batch_end))

        batch_found = 0
        with ThreadPoolExecutor(max_workers=workers) as executor:
            futures = {executor.submit(fetch_event_detail, idx): idx for idx in batch_ids}
            for future in as_completed(futures):
                idx = futures[future]
                try:
                    event = future.result()
                    if event:
                        year = get_year_from_event(event)
                        if year and (target_years is None or year in target_years):
                            if year not in events_by_year:
                                events_by_year[year] = []
                            events_by_year[year].append(event)
                            batch_found += 1
                            consecutive_empty = 0
                        elif year:
                            batch_found += 1
                            consecutive_empty = 0
                            if year not in events_by_year:
                                events_by_year[year] = []
                            events_by_year[year].append(event)
                    else:
                        not_found += 1
                        consecutive_empty += 1
                except Exception as e:
                    not_found += 1

        found += batch_found
        progress = (batch_end - start_idx) / total * 100
        sys.stdout.write(f"\r  [{progress:5.1f}%] idx {batch_start}-{batch_end-1} | found: {found} | empty: {not_found} | batch: +{batch_found}    ")
        sys.stdout.flush()

        # Save checkpoint every 500 IDs
        if (batch_start - start_idx) % 500 < batch_size:
            save_checkpoint(batch_end, events_by_year)
            for y, evts in events_by_year.items():
                save_year_data(y, evts)

        # Rate limiting
        time.sleep(0.05)

    # Final save
    print(f"\n\nDone! Total found: {found}")
    for y in sorted(events_by_year.keys()):
        path = save_year_data(y, events_by_year[y])
        print(f"  {y}: {len(events_by_year[y])} events -> {path}")

    # Also extract speakers
    for y in sorted(events_by_year.keys()):
        speakers = extract_speakers(events_by_year[y])
        sp_path = os.path.join(DATA_DIR, f"kma_speakers_{y}_full.json")
        with open(sp_path, 'w', encoding='utf-8') as f:
            json.dump(speakers, f, ensure_ascii=False, indent=2)
        print(f"  {y}: {len(speakers)} speaker entries -> {sp_path}")

    # Clean up checkpoint
    if os.path.exists(CHECKPOINT_FILE):
        os.remove(CHECKPOINT_FILE)

    return events_by_year


def extract_speakers(detailed_events):
    """Extract flat speaker list from detailed events"""
    speakers = []
    for event in detailed_events:
        for sess in event.get('sessions', []):
            speakers.append({
                'eduidx': event['eduidx'],
                'event_title': event.get('title', ''),
                'organization': event.get('organization', ''),
                'organizer': event.get('organizer', ''),
                'event_date': event.get('date', ''),
                'keywords': event.get('keywords', ''),
                'region': event.get('region', ''),
                'venue': event.get('venue', ''),
                'expected_attendees': event.get('expected_attendees_num', 0),
                'credit': event.get('credit_num', 0),
                'total_hours': event.get('total_hours', ''),
                'session_type': sess['type'],
                'session_date': sess['date'],
                'session_time': sess['time'],
                'presentation_title': sess['title'],
                'speaker_name': sess['speaker'],
                'affiliation': sess['affiliation'],
            })
    return speakers


def main():
    args = sys.argv[1:]

    if '--resume' in args:
        cp = load_checkpoint()
        if cp:
            print(f"Resuming from eduidx {cp['last_eduidx']}")
            print(f"Previous counts: {cp['counts']}")
            scan_range(GLOBAL_MIN, GLOBAL_MAX, resume_from=cp['last_eduidx'])
        else:
            print("No checkpoint found. Starting fresh.")
            scan_range(GLOBAL_MIN, GLOBAL_MAX)
    elif len(args) == 1:
        year = int(args[0])
        if year in YEAR_RANGES:
            lo, hi = YEAR_RANGES[year]
            print(f"Scanning year {year}: eduidx {lo}-{hi}")
            scan_range(lo, hi, target_years={year})
        else:
            print(f"Unknown year {year}. Use 2016-2026.")
    elif len(args) == 2:
        y1, y2 = int(args[0]), int(args[1])
        lo = min(YEAR_RANGES.get(y, (GLOBAL_MIN, GLOBAL_MAX))[0] for y in range(y1, y2+1) if y in YEAR_RANGES)
        hi = max(YEAR_RANGES.get(y, (GLOBAL_MIN, GLOBAL_MAX))[1] for y in range(y1, y2+1) if y in YEAR_RANGES)
        years = set(range(y1, y2+1))
        print(f"Scanning years {y1}-{y2}: eduidx {lo}-{hi}")
        scan_range(lo, hi, target_years=years)
    else:
        print("KMA Full Scraper - Sequential eduidx scanning")
        print("=" * 60)
        print(f"Range: {GLOBAL_MIN} -> {GLOBAL_MAX} ({GLOBAL_MAX - GLOBAL_MIN + 1} IDs)")
        print(f"Estimated time: ~{(GLOBAL_MAX - GLOBAL_MIN) / 50 * 0.3 / 60:.0f} min (5 workers)")
        print()
        scan_range(GLOBAL_MIN, GLOBAL_MAX)


if __name__ == '__main__':
    main()

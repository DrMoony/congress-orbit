#!/usr/bin/env python3
"""
KMA Detail Scraper v2 - Full field capture
Fetches: 기관명, 주관, 교육일자, 키워드, 지역, 장소, 참가예상인원,
         교육시간, 승인평점, 세부교육(교육제목/시간/강사/소속)

Usage:
  python3 kma_detail_scraper.py                          # Default: today ~ +30 days
  python3 kma_detail_scraper.py 2024-10-01 2024-10-31    # Custom range
  python3 kma_detail_scraper.py 2016 2025                # Full year range
"""

import requests
from bs4 import BeautifulSoup
import json
import re
import time
import os
import sys
import calendar
from datetime import datetime, timedelta

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8',
}

BASE_URL = "https://edu.kma.org/edu/schedule.asp"
DETAIL_URL = "https://edu.kma.org/edu/schedule_view"
DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")


def fetch_events_for_period(start_dt, end_dt):
    """Fetch all event listings for a date range (paginated)"""
    all_events = []
    page = 1

    while True:
        params = {
            'start_dt': start_dt,
            'end_dt': end_dt,
            'pageNo': str(page),
        }
        try:
            resp = requests.get(BASE_URL, params=params, headers=HEADERS, timeout=15)
            if resp.status_code != 200:
                break
        except Exception as e:
            print(f"    [ERROR] Page {page}: {e}")
            break

        soup = BeautifulSoup(resp.text, 'lxml')
        titles = soup.find_all('p', class_='mb5')
        if not titles:
            break

        for p in titles:
            onclick = p.get('onclick', '')
            match = re.search(r'viewer\((\d+)\)', onclick)
            eduidx = match.group(1) if match else None

            title_text = p.get_text(strip=True)
            credit_match = re.search(r'평점\s*(\d+)', title_text)
            credit = int(credit_match.group(1)) if credit_match else 0
            title = re.sub(r'평점\s*\d+', '', title_text).strip()

            ul = p.find_next_sibling('ul', class_='cyberKindList')
            date_str = org = location = ''
            if ul:
                for li in ul.find_all('li'):
                    text = li.get_text(strip=True)
                    if '교육일자' in text:
                        date_str = text.replace('교육일자', '').strip()
                    elif '기관명' in text:
                        span = li.find('span', title=True)
                        org = span['title'] if span else text.replace('기관명', '').strip()
                    elif '장소' in text:
                        span = li.find('span', title=True)
                        location = span['title'] if span else text.replace('장소', '').strip()

            if eduidx:
                all_events.append({
                    'eduidx': eduidx,
                    'title': title,
                    'credit': credit,
                    'date': date_str,
                    'organization': org,
                    'location': location,
                })

        page_links = soup.find_all('a', onclick=re.compile(r'goPage'))
        max_page = 1
        for pl in page_links:
            m = re.search(r'goPage\((\d+)\)', pl.get('onclick', ''))
            if m:
                max_page = max(max_page, int(m.group(1)))

        if page >= max_page:
            break
        page += 1
        time.sleep(0.3)

    return all_events


def fetch_event_detail(eduidx):
    """Fetch and parse detail page with all KMA fields"""
    try:
        resp = requests.get(f"{DETAIL_URL}?eduidx={eduidx}", headers=HEADERS, timeout=15)
        if resp.status_code != 200:
            return None
    except:
        return None

    soup = BeautifulSoup(resp.text, 'lxml')
    detail = {'eduidx': eduidx}

    tables = soup.find_all('table')

    # === Table 0: Meta info ===
    if len(tables) >= 1:
        for row in tables[0].find_all('tr'):
            cells = row.find_all(['th', 'td'])
            # Process pairs: (key, value) - some rows have 4 cells (2 pairs)
            for i in range(0, len(cells) - 1, 2):
                key = cells[i].get_text(strip=True)
                val = cells[i + 1].get_text(strip=True)
                if key and val:
                    detail[key] = val

    # === Table 1: Credit info ===
    if len(tables) >= 2:
        for row in tables[1].find_all('tr'):
            cells = row.find_all(['th', 'td'])
            for i in range(0, len(cells) - 1, 2):
                key = cells[i].get_text(strip=True)
                val = cells[i + 1].get_text(strip=True)
                if key and val:
                    detail[key] = val

    # === Normalize to standard fields ===
    event = {
        'eduidx': eduidx,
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

    # Parse attendees number
    att_match = re.search(r'(\d[\d,]*)', event['expected_attendees'])
    event['expected_attendees_num'] = int(att_match.group(1).replace(',', '')) if att_match else 0

    # Parse credit number
    credit_match = re.search(r'(\d+)', event['credit'])
    event['credit_num'] = int(credit_match.group(1)) if credit_match else 0

    # === Table 2: Session/Speaker details ===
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
                # Only include actual talks (not breaks/meals)
                if sess['type'] in ('교육시간', '토론') and sess['speaker'] and sess['speaker'] != '-':
                    sessions.append(sess)

    event['sessions'] = sessions
    event['session_count'] = len(sessions)

    return event


def scrape_month(year, month):
    """Scrape all events for a single month"""
    last_day = calendar.monthrange(year, month)[1]
    start_dt = f"{year}-{month:02d}-01"
    end_dt = f"{year}-{month:02d}-{last_day}"
    return fetch_events_for_period(start_dt, end_dt)


def scrape_year_listings(year):
    """Scrape event listings for a full year"""
    all_events = []
    for month in range(1, 13):
        sys.stdout.write(f"  {year}-{month:02d}... ")
        sys.stdout.flush()
        events = scrape_month(year, month)
        all_events.extend(events)
        print(f"{len(events)} events")
        time.sleep(0.3)
    return all_events


def scrape_details_batch(events, label=""):
    """Fetch detail pages for a batch of events"""
    detailed = []
    total = len(events)
    speakers_total = 0

    for i, event in enumerate(events):
        if (i + 1) % 20 == 0 or i == 0:
            sys.stdout.write(f"\r  Detail {i+1}/{total}...")
            sys.stdout.flush()

        detail = fetch_event_detail(event['eduidx'])
        if detail:
            # Merge listing info as fallback
            if not detail['title']:
                detail['title'] = event.get('title', '')
            if not detail['organization']:
                detail['organization'] = event.get('organization', '')
            if not detail['date']:
                detail['date'] = event.get('date', '')
            detail['listing_location'] = event.get('location', '')
            detailed.append(detail)
            speakers_total += detail.get('session_count', 0)

        time.sleep(0.3)

    print(f"\r  Completed: {len(detailed)} details, {speakers_total} speaker entries")
    return detailed


def main():
    os.makedirs(DATA_DIR, exist_ok=True)

    args = sys.argv[1:]

    # Determine mode
    if len(args) == 2 and len(args[0]) == 4 and len(args[1]) == 4:
        # Year range mode: python3 script.py 2016 2025
        start_year = int(args[0])
        end_year = int(args[1])
        mode = 'year_range'
    elif len(args) == 2:
        # Date range mode
        start_date = args[0]
        end_date = args[1]
        mode = 'date_range'
    else:
        # Default: today ~ +30 days
        today = datetime.now()
        start_date = today.strftime('%Y-%m-%d')
        end_date = (today + timedelta(days=30)).strftime('%Y-%m-%d')
        mode = 'date_range'

    print(f"KMA Detail Scraper v2")
    print("=" * 60)

    if mode == 'year_range':
        print(f"Mode: Full year range {start_year}-{end_year}")

        for year in range(start_year, end_year + 1):
            print(f"\n{'='*60}")
            print(f"  YEAR {year}")
            print(f"{'='*60}")

            # Step 1: Get listings
            print(f"\n  [1/2] Fetching event listings...")
            events = scrape_year_listings(year)
            print(f"  >>> {year}: {len(events)} events")

            # Save listings
            listings_path = os.path.join(DATA_DIR, f"kma_events_{year}.json")
            with open(listings_path, 'w', encoding='utf-8') as f:
                json.dump(events, f, ensure_ascii=False, indent=2)

            # Step 2: Fetch details (in monthly batches to save incrementally)
            print(f"\n  [2/2] Fetching details...")
            year_details = []

            # Group events by month for incremental saving
            month_groups = {}
            for e in events:
                if e['date']:
                    m = e['date'][:7]  # YYYY-MM
                else:
                    m = f'{year}-00'
                if m not in month_groups:
                    month_groups[m] = []
                month_groups[m].append(e)

            for month_key in sorted(month_groups.keys()):
                month_events = month_groups[month_key]
                print(f"\n  {month_key} ({len(month_events)} events):")
                details = scrape_details_batch(month_events, month_key)
                year_details.extend(details)

                # Save incrementally
                detail_path = os.path.join(DATA_DIR, f"kma_details_{year}.json")
                with open(detail_path, 'w', encoding='utf-8') as f:
                    json.dump(year_details, f, ensure_ascii=False, indent=2)

            # Extract speakers
            speakers = extract_speakers(year_details)
            speakers_path = os.path.join(DATA_DIR, f"kma_speakers_{year}.json")
            with open(speakers_path, 'w', encoding='utf-8') as f:
                json.dump(speakers, f, ensure_ascii=False, indent=2)

            print(f"\n  {year} DONE: {len(year_details)} details, {len(speakers)} speaker entries")
            print(f"  Saved: {detail_path}")
            print(f"  Saved: {speakers_path}")

            time.sleep(2)

    else:
        print(f"Mode: Date range {start_date} ~ {end_date}")

        print(f"\n[1/3] Fetching event listings...")
        events = fetch_events_for_period(start_date, end_date)
        print(f"  Found {len(events)} events")

        print(f"\n[2/3] Fetching details...")
        detailed = scrape_details_batch(events)

        speakers = extract_speakers(detailed)

        print(f"\n[3/3] Saving...")
        detail_path = os.path.join(DATA_DIR, f"kma_details_{start_date}_{end_date}.json")
        with open(detail_path, 'w', encoding='utf-8') as f:
            json.dump(detailed, f, ensure_ascii=False, indent=2)

        speakers_path = os.path.join(DATA_DIR, f"kma_speakers_{start_date}_{end_date}.json")
        with open(speakers_path, 'w', encoding='utf-8') as f:
            json.dump(speakers, f, ensure_ascii=False, indent=2)

        print(f"  Details: {detail_path} ({len(detailed)} events)")
        print(f"  Speakers: {speakers_path} ({len(speakers)} entries)")

    print_summary()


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


def print_summary():
    """Print summary of all data files"""
    print(f"\n{'='*60}")
    print("ALL DATA FILES:")
    print(f"{'='*60}")
    if os.path.exists(DATA_DIR):
        for f in sorted(os.listdir(DATA_DIR)):
            if f.endswith('.json'):
                size = os.path.getsize(os.path.join(DATA_DIR, f))
                print(f"  {size/1024:8.1f}KB | {f}")


if __name__ == '__main__':
    main()

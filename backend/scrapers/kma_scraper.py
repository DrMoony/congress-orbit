#!/usr/bin/env python3
"""
KMA Education Center Scraper (대한의사협회 연수교육센터)
https://edu.kma.org/edu/schedule.asp

Scrapes ALL conferences/education events from 2020-2025.
GET request with date params returns paginated results.
"""

import requests
from bs4 import BeautifulSoup
import json
import re
import time
import os
import sys

HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8',
}

BASE_URL = "https://edu.kma.org/edu/schedule.asp"
DETAIL_URL = "https://edu.kma.org/edu/schedule_view"
OUTPUT_DIR = "/sessions/wizardly-sleepy-edison/congress-analysis/backend/scrapers/data"


def fetch_page(start_dt, end_dt, page_no=1, retries=3):
    """Fetch a search results page"""
    params = {
        'start_dt': start_dt,
        'end_dt': end_dt,
        'pageNo': str(page_no),
    }
    for attempt in range(retries):
        try:
            resp = requests.get(BASE_URL, params=params, headers=HEADERS, timeout=15)
            if resp.status_code == 200:
                return resp.text
        except Exception as e:
            if attempt < retries - 1:
                time.sleep(2)
            else:
                print(f"  [ERROR] Failed after {retries} attempts: {e}")
    return None


def parse_events(html):
    """Parse events from search results page"""
    soup = BeautifulSoup(html, 'lxml')
    events = []

    titles = soup.find_all('p', class_='mb5')
    for p in titles:
        onclick = p.get('onclick', '')
        eduidx_match = re.search(r'viewer\((\d+)\)', onclick)
        eduidx = eduidx_match.group(1) if eduidx_match else None

        title_text = p.get_text(strip=True)
        credit_match = re.search(r'평점\s*(\d+)', title_text)
        credit = int(credit_match.group(1)) if credit_match else 0
        title = re.sub(r'평점\s*\d+', '', title_text).strip()

        ul = p.find_next_sibling('ul', class_='cyberKindList')
        date_str = ''
        org = ''
        location = ''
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
            events.append({
                'eduidx': eduidx,
                'title': title,
                'credit': credit,
                'date': date_str,
                'organization': org,
                'location': location,
            })

    # Check max page
    max_page = 1
    page_links = soup.find_all('a', onclick=re.compile(r'goPage'))
    for pl in page_links:
        match = re.search(r'goPage\((\d+)\)', pl.get('onclick', ''))
        if match:
            max_page = max(max_page, int(match.group(1)))

    return events, max_page


def fetch_detail(eduidx, retries=2):
    """Fetch event detail page"""
    for attempt in range(retries):
        try:
            resp = requests.get(f"{DETAIL_URL}?eduidx={eduidx}", headers=HEADERS, timeout=10)
            if resp.status_code == 200:
                return resp.text
        except:
            time.sleep(1)
    return None


def parse_detail(html):
    """Parse event detail for session/speaker info"""
    soup = BeautifulSoup(html, 'lxml')
    detail = {}

    # Extract key-value pairs from table rows
    for row in soup.find_all('tr'):
        cells = row.find_all(['th', 'td'])
        if len(cells) == 2:
            key = cells[0].get_text(strip=True)
            val = cells[1].get_text(strip=True)
            if key and val:
                detail[key] = val

    # Extract full text for additional parsing
    main_content = soup.find('div', class_=re.compile(r'content|detail|view', re.I))
    if main_content:
        detail['_content_text'] = main_content.get_text('\n', strip=True)[:3000]
    else:
        detail['_content_text'] = soup.get_text('\n', strip=True)[:3000]

    return detail


def scrape_month(year, month):
    """Scrape all events for a given month"""
    import calendar
    last_day = calendar.monthrange(year, month)[1]
    start_dt = f"{year}-{month:02d}-01"
    end_dt = f"{year}-{month:02d}-{last_day}"

    all_events = []
    page = 1

    while True:
        html = fetch_page(start_dt, end_dt, page)
        if not html:
            break

        events, max_page = parse_events(html)
        if not events:
            break

        all_events.extend(events)

        if page >= max_page:
            break

        page += 1
        time.sleep(0.5)

    return all_events


def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    all_events = []
    start_year = int(sys.argv[1]) if len(sys.argv) > 1 else 2020
    end_year = int(sys.argv[2]) if len(sys.argv) > 2 else 2025

    print(f"Scraping KMA Education Center: {start_year}-{end_year}")
    print("=" * 60)

    for year in range(start_year, end_year + 1):
        year_events = []
        for month in range(1, 13):
            sys.stdout.write(f"  {year}-{month:02d}... ")
            sys.stdout.flush()

            events = scrape_month(year, month)
            year_events.extend(events)
            print(f"{len(events)} events")

            time.sleep(0.5)

        all_events.extend(year_events)
        print(f"  >>> {year} total: {len(year_events)} events")

        # Save yearly file
        year_path = os.path.join(OUTPUT_DIR, f"kma_events_{year}.json")
        with open(year_path, 'w', encoding='utf-8') as f:
            json.dump(year_events, f, ensure_ascii=False, indent=2)
        print(f"  Saved: {year_path}")
        print()

    # Save complete file
    all_path = os.path.join(OUTPUT_DIR, "kma_events_all.json")
    with open(all_path, 'w', encoding='utf-8') as f:
        json.dump(all_events, f, ensure_ascii=False, indent=2)

    # Summary
    print("=" * 60)
    print(f"TOTAL: {len(all_events)} events ({start_year}-{end_year})")
    print(f"Saved to: {all_path}")

    # Stats by organization
    from collections import Counter
    orgs = Counter(e['organization'] for e in all_events)
    print(f"\nTop 20 organizations:")
    for org, count in orgs.most_common(20):
        print(f"  {count:4d} | {org}")


if __name__ == '__main__':
    main()

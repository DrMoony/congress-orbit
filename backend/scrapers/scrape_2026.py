#!/usr/bin/env python3
"""Scrape 2026 Jan-May from KMA"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))

# Patch DATA_DIR to local path
import kma_detail_scraper as scraper
scraper.DATA_DIR = os.path.join(os.path.dirname(__file__), 'data')

import json, calendar, time

DATA_DIR = scraper.DATA_DIR
year = 2026
all_details = []

for month in range(1, 6):  # Jan through May
    last_day = calendar.monthrange(year, month)[1]
    start_dt = f"{year}-{month:02d}-01"
    end_dt = f"{year}-{month:02d}-{last_day}"
    
    print(f"\n=== {year}-{month:02d} ===")
    print(f"  Fetching listings {start_dt} ~ {end_dt}...")
    events = scraper.fetch_events_for_period(start_dt, end_dt)
    print(f"  Found {len(events)} events")
    
    if events:
        print(f"  Fetching details...")
        details = scraper.scrape_details_batch(events, f"{year}-{month:02d}")
        all_details.extend(details)
        
        # Save incrementally
        detail_path = os.path.join(DATA_DIR, f"kma_details_{year}.json")
        with open(detail_path, 'w', encoding='utf-8') as f:
            json.dump(all_details, f, ensure_ascii=False, indent=2)
        print(f"  Saved: {len(all_details)} total events so far")
    
    time.sleep(1)

# Final save
detail_path = os.path.join(DATA_DIR, f"kma_details_{year}.json")
with open(detail_path, 'w', encoding='utf-8') as f:
    json.dump(all_details, f, ensure_ascii=False, indent=2)

print(f"\n{'='*60}")
print(f"DONE: {len(all_details)} events for 2026 (Jan-May)")
print(f"Saved: {detail_path}")

# Extract speakers
speakers = scraper.extract_speakers(all_details)
speakers_path = os.path.join(DATA_DIR, f"kma_speakers_{year}.json")
with open(speakers_path, 'w', encoding='utf-8') as f:
    json.dump(speakers, f, ensure_ascii=False, indent=2)
print(f"Speakers: {speakers_path} ({len(speakers)} entries)")

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import * as XLSX from 'xlsx';
import { describe, expect, it } from 'vitest';
import { createGeocodingProvider } from '../src/lib/server/verification-providers';
import {
  applyCandidates,
  inferCategory,
  main,
  parseWeekdays,
  requireApplyDatabaseUrl,
  searchGeocodeWithRetry,
} from '../scripts/import-dataset.mjs';
import {
  assessFixedVenueGeocode,
  buildGeocodingQuery,
  choosePrimarySheet,
  classifyLocation,
  isApprovedAtalServingWindow,
  parseServingWindow,
  sanitizeErrorForLog,
} from '../src/lib/dataset-import-audit';

XLSX.set_fs(fs);

describe('dataset import audit utilities', () => {
  const exactVenue = {
    label: 'Gurdwara Sis Ganj Sahib', formattedAddress: 'Gurdwara Sis Ganj Sahib, Chandni Chowk, Delhi 110006, India',
    latitude: 28.656, longitude: 77.232, locality: 'Chandni Chowk', city: 'Delhi', state: 'Delhi',
    country: 'India', countryCode: 'in', resultType: 'amenity', confidence: 0.95,
    confidenceCityLevel: 0.99, confidenceStreetLevel: 0.9, confidenceBuildingLevel: 0.9,
    matchType: 'full_match', provider: 'geoapify',
  };
  const exactSource = { venue: 'Gurdwara Sis Ganj Sahib', address: 'Gurdwara Sis Ganj Sahib, Chandni Chowk, Delhi 110006', locality: 'Chandni Chowk' };
  const baseRow = {
    'Record ID': 'TEST01',
    'Meal / bhandara name': 'Atal Canteen - Test Venue',
    Organiser: 'Delhi Community Office',
    'Location / address': 'Test Venue, Central Delhi',
    Area: 'Central Delhi',
    Recurrence: 'Daily lunch and dinner',
    'Meal serving window (IST)': '11:00-14:00 and 18:30-21:30',
    'Price (INR)': '0',
    'Basic menu': 'Vegetarian lunch and dinner',
    'Eligibility / access': 'Free and open to all',
    'Evidence type': 'Official scheme page',
    'Evidence date / freshness': '2026-10-01',
    'Unverified fields / limitations': 'Current vendor and operation not confirmed.',
    'Source URLs': 'https://example.test/source',
    'Source locator': 'Programme schedule, page 2',
    'Web checked on': '2026-10-01',
  };
  async function dryRows(rows: Record<string, string>[], postcode = '110001', existingRows: Record<string, string>[] = [], geocode?: (address: string) => Promise<unknown>) {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'bhandara-import-test-'));
    try {
      const book = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(rows), 'Meals');
      XLSX.writeFile(book, path.join(cwd, 'input.xlsx'));
      const report = await main(['--file=input.xlsx', '--report=report.json'], {
        cwd,
        geocode: geocode ?? (async (query: string) => {
          const source = rows.find((row) => query.includes(row['Location / address'] ?? '')) ?? rows[0];
          return { label: source['Meal / bhandara name'], formattedAddress: query,
            latitude: 28.63, longitude: 77.22, postcode, state: 'Delhi', country: 'India', countryCode: 'in',
            resultType: 'amenity', matchType: 'full_match', confidence: 0.95, confidenceCityLevel: 0.99,
            provider: 'geoapify' };
        }),
        existingRecords: { checked: true, rows: existingRows },
      });
      expect(JSON.parse(fs.readFileSync(path.join(cwd, 'report.json'), 'utf8')).actual_imported).toBe(0);
      return report;
    } finally {
      if (!cwd.startsWith(path.join(os.tmpdir(), 'bhandara-import-test-'))) throw new Error('Unsafe fixture path');
      fs.rmSync(cwd, { recursive: true, force: true });
    }
  }
  function candidate() {
    return {
      row: 2, record_id: 'TEST01', title: 'Atal Canteen - Test Venue',
      description: 'Source: https://example.test/source. Current operation not confirmed.',
      organizer: 'Delhi Community Office', venue: 'Atal Canteen - Test Venue',
      address: 'Test Venue, Central Delhi', locality: 'Central Delhi', city: 'Delhi', state: 'Delhi',
      postal_code: '110001', latitude: 28.63, longitude: 77.22, campus: 'other',
      category: 'community-meal', starts_at: null, ends_at: null,
      recurring: true, weekdays: [0, 1, 2, 3, 4, 5, 6],
      food: 'Vegetarian lunch and dinner', access_info: 'Free and open to all',
      serving_start_time: '11:00', serving_end_time: '14:00',
      serving_start_time_2: '18:30', serving_end_time_2: '21:30',
      recurrence_starts_on: null, recurrence_ends_on: null,
    };
  }
  function fakeClient({ contributorRows = [{ id: randomUUID() }], existingRows = [] as Array<{ title: string; address: string; city: string }>, failQuery = '', failCommit = false } = {}) {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const rows = [...existingRows];
    const client = {
      calls,
      async query(sql: string, params?: unknown[]) {
        calls.push({ sql, params });
        if (failQuery && sql.includes(failQuery)) throw new Error('query failed');
        if (sql === 'COMMIT' && failCommit) throw new Error('commit failed');
        if (sql.includes('from public.contributors')) return { rows: contributorRows };
        if (sql.includes('select title,address,city from public.bhandaras')) return { rows };
        if (sql.startsWith('insert into public.bhandaras')) {
          rows.push({ title: String(params?.[1]), address: String(params?.[5]), city: String(params?.[7]) });
          return { rows: [{ id: randomUUID() }] };
        }
        return { rows: [] };
      },
    };
    return client;
  }
  it('selects the Meals sheet from the workbook structure', () => {
    expect(choosePrimarySheet(['Method', 'Meals', 'Verification leads'])).toBe('Meals');
  });

  it('sanitizes secret-bearing error text before logging', () => {
    const message = 'Geocoding failed: GEOAPIFY_API_KEY=secret and Authorization: Bearer token';
    expect(sanitizeErrorForLog(message)).not.toContain('secret');
    expect(sanitizeErrorForLog(message)).not.toContain('token');
  });

  it('allows a Delhi address with blank city/state to be geocoded using Delhi context', () => {
    const result = classifyLocation({
      address: 'Hare Krishna Hills, Sant Nagar Main Road',
      locality: 'Sant Nagar',
      city: '',
      state: '',
    });

    expect(result.category).toBe('GEOCODABLE_FIXED');
    expect(buildGeocodingQuery('Hare Krishna Hills, Sant Nagar Main Road', 'Sant Nagar', '', '')).toContain('Delhi');
  });

  it('keeps mobile or changing sites out of geocoding', () => {
    expect(classifyLocation({
      address: 'Different areas in Delhi',
      locality: 'Mobile distribution',
      city: '',
      state: '',
    }).category).toBe('MOBILE_OR_CHANGING');
    expect(classifyLocation({
      title: 'Gurdwara Moti Bagh Sahib langar',
      address: 'Moti Bagh, Delhi', locality: 'Moti Bagh', city: 'Delhi',
    }).category).toBe('AMBIGUOUS_FIXED');
  });

  it('accepts an exact venue but rejects city, locality, outside-Delhi and weak district matches', () => {
    expect(assessFixedVenueGeocode(exactVenue, exactSource)).toBe('accepted');
    expect(assessFixedVenueGeocode({ ...exactVenue, label: 'Delhi', resultType: 'city' }, exactSource)).toBe('generic_result_type');
    expect(assessFixedVenueGeocode({ ...exactVenue, label: 'Chandni Chowk', resultType: 'suburb' }, exactSource)).toBe('generic_result_type');
    expect(assessFixedVenueGeocode({ ...exactVenue, state: 'Haryana' }, exactSource)).toBe('outside_delhi');
    expect(assessFixedVenueGeocode({ ...exactVenue, state: undefined, city: undefined }, exactSource)).toBe('missing_region_metadata');
    expect(assessFixedVenueGeocode({ ...exactVenue, matchType: 'match_by_city_or_disrict' }, exactSource)).toBe('generic_match_type');
    expect(assessFixedVenueGeocode({ ...exactVenue, confidence: 0.55 }, exactSource)).toBe('low_confidence');
    expect(assessFixedVenueGeocode({ ...exactVenue, confidence: undefined }, exactSource)).toBe('missing_quality_metadata');
    expect(assessFixedVenueGeocode({ ...exactVenue, label: 'Unrelated Building',
      formattedAddress: 'Unrelated Building, Chandni Chowk, Delhi 110006', resultType: 'building' }, exactSource))
      .toBe('venue_address_mismatch');
  });

  it('constrains Geoapify to India and Delhi while retaining response quality metadata', async () => {
    const originalFetch = globalThis.fetch;
    let requestUrl: URL | undefined;
    globalThis.fetch = async (input) => {
      requestUrl = new URL(String(input));
      return { ok: true, json: async () => ({ features: [{
        geometry: { coordinates: [77.232, 28.656] }, properties: {
          name: exactVenue.label, formatted: exactVenue.formattedAddress, lat: exactVenue.latitude, lon: exactVenue.longitude,
          locality: exactVenue.locality, city: exactVenue.city, state: exactVenue.state,
          country: exactVenue.country, country_code: exactVenue.countryCode, result_type: exactVenue.resultType,
          rank: { confidence: exactVenue.confidence, confidence_city_level: exactVenue.confidenceCityLevel,
            confidence_street_level: exactVenue.confidenceStreetLevel, confidence_building_level: exactVenue.confidenceBuildingLevel,
            match_type: exactVenue.matchType },
        },
      }] }) } as Response;
    };
    try {
      const provider = createGeocodingProvider({ GEOCODING_PROVIDER: 'geoapify', GEOAPIFY_API_KEY: 'test-key' },
        { geoapifyFilter: 'rect:76.80,28.35,77.45,28.90|countrycode:in' });
      const result = await provider!.search('Gurdwara Sis Ganj Sahib, Chandni Chowk, Delhi');
      expect(requestUrl?.searchParams.get('filter')).toBe('rect:76.80,28.35,77.45,28.90|countrycode:in');
      expect(requestUrl?.searchParams.get('text')).toContain('Chandni Chowk');
      expect(result[0]).toMatchObject({ countryCode: 'in', resultType: 'amenity', matchType: 'full_match', confidenceBuildingLevel: 0.9 });
    } finally { globalThis.fetch = originalFetch; }
  });

  it('retries a timeout within a fixed limit and preserves manual review after exhaustion', async () => {
    let calls = 0;
    const recovered = await searchGeocodeWithRetry({ search: async () => {
      calls += 1;
      if (calls === 1) throw new DOMException('timed out', 'TimeoutError');
      return [exactVenue];
    } }, 'venue', { maxAttempts: 3, delay: async () => {} });
    expect(recovered.attempts).toBe(2);
    expect(recovered.matches[0]).toMatchObject({ label: exactVenue.label });
    let failures = 0;
    const exhausted = await dryRows([baseRow], '', [], async (query) => searchGeocodeWithRetry({ search: async () => {
      failures += 1;
      throw new DOMException('timed out', 'TimeoutError');
    } }, query, { maxAttempts: 3, delay: async () => {} }));
    expect(failures).toBe(3);
    expect(exhausted.ready_to_import).toBe(0);
    expect(exhausted.geocoding_timeout_failures).toBe(1);
    expect(exhausted.manual_review_reason_breakdown.geocoding_error).toBe(1);
    expect(exhausted.geocoding_diagnostics[0]).toMatchObject({ attempt_count: 3, accepted: false, rejection_reason: 'geocoding_error' });
  });

  it('revalidates a cached generic result for every row instead of accepting its coordinate', async () => {
    let requests = 0;
    const report = await dryRows([baseRow, { ...baseRow, 'Record ID': 'TEST02' }], '', [], async () => {
      requests += 1;
      return { ...exactVenue, label: 'Delhi', formattedAddress: 'Delhi, India', resultType: 'city', latitude: 28.6667, longitude: 77.1 };
    });
    expect(requests).toBe(1);
    expect(report.ready_to_import).toBe(0);
    expect(report.safely_geocoded).toBe(0);
    expect(report.geocoding_diagnostics.map((entry) => [entry.record_id, entry.rejection_reason]))
      .toEqual([['TEST01', 'generic_result_type'], ['TEST02', 'generic_result_type']]);
  });

  it('shortens only ATAL054 display title while preserving its complete address', async () => {
    const fullAddress = 'Atal Canteen, Sadh Nagar, Palam, Near Community Centre and Delhi Metro Link Road, New Delhi 110045';
    const report = await dryRows([{ ...baseRow, 'Record ID': 'ATAL054',
      'Meal / bhandara name': 'Atal Canteen - Sadh Nagar, Palam, Near Community Centre and Delhi Metro Link Road, New Delhi 110045, Government Community Meal Programme',
      'Location / address': fullAddress, Area: 'Sadh Nagar' }]);
    expect(report.ready_to_import).toBe(1);
    expect(report.ready_to_import_rows[0]).toMatchObject({ title: 'Atal Canteen - Sadh Nagar, Palam', address: fullAddress });
  });

  it('preserves separate Atal lunch and dinner windows instead of collapsing them', () => {
    const parsed = parseServingWindow('11:00-14:00 and 18:30-21:30');
    expect(parsed.multipleWindows).toBe(true);
    expect(parsed.windows).toHaveLength(2);
    expect(parsed.windows?.map((value) => value.text)).toEqual(['11:00-14:00', '18:30-21:30']);
    expect(isApprovedAtalServingWindow('Atal Canteen - Holambi Khurd', parsed.windows)).toBe(true);
    expect(isApprovedAtalServingWindow('Other meal venue', parsed.windows)).toBe(false);
    expect(isApprovedAtalServingWindow('Atal Canteen - Holambi Khurd', [{ start: '11:00', end: '21:30' }])).toBe(false);
  });

  it('treats open-ended schedule text as ambiguous rather than invalid location data', () => {
    const parsed = parseServingWindow('Not published / not verified');
    expect(parsed.ambiguous).toBe(true);
    expect(parsed.reason).toMatch(/ambiguous|open-ended|not published/i);
  });

  it('standalone importer dependencies do not reach the server-only geocoding wrapper', () => {
    const source = fs.readFileSync(new URL('../scripts/import-dataset.mjs', import.meta.url), 'utf8');
    expect(source).not.toContain('../src/lib/server/verification-providers.ts');
    expect(source).toContain('../src/lib/geocoding.ts');
    expect(source).not.toContain('server-only');
  });

  it('maps daily recurrence to all weekdays', () => {
    expect(parseWeekdays('Daily')).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(parseWeekdays('Daily lunch and dinner, scheme schedule')).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(parseWeekdays('Page states every day except Sunday')).toEqual([]);
  });

  it('maps explicit weekday lists without guessing', () => {
    expect(parseWeekdays('Monday and Thursday')).toEqual([1, 4]);
    expect(parseWeekdays('Every Sunday')).toEqual([0]);
  });

  it('classifies supported record categories conservatively', () => {
    expect(inferCategory({ title: 'Atal Canteen - Holambi Khurd' })).toBe('community-meal');
    expect(inferCategory({ title: 'Gurdwara Langar', organizer: 'Gurdwara Sangat' })).toBe('langar');
    expect(inferCategory({ title: 'Bhandara Seva', organizer: 'Bhandara Committee' })).toBe('bhandara');
    expect(inferCategory({ title: 'ISKCON East of Kailash Annadanam' })).toBe('community-meal');
    expect(inferCategory({ title: 'Ek Asha Jan Rasoi - Gandhi Nagar' })).toBe('community-meal');
    expect(inferCategory({ title: 'Meals for Needy', organizer: 'Local group' })).toBe('ambiguous_category');
  });

  it('dry-run is non-mutating and retains the exact Atal dual windows and limitations', async () => {
    const report = await dryRows([baseRow]);
    expect(report.dry_run).toBe(true);
    expect(report.actual_imported).toBe(0);
    expect(report.imported_ids).toEqual({});
    expect(report.ready_to_import).toBe(1);
    expect(report.ready_to_import_rows[0]).toMatchObject({
      serving_start_time: '11:00', serving_end_time: '14:00',
      serving_start_time_2: '18:30', serving_end_time_2: '21:30',
      starts_at: null, ends_at: null, postal_code: '110001',
    });
    expect(report.ready_to_import_rows[0].description).toContain('Current vendor and operation not confirmed.');
    expect(report.ready_to_import_rows[0].description).toContain('https://example.test/source');
  });
  it('accepts precise non-Atal dual and single windows', async () => {
    const dual = await dryRows([{ ...baseRow, 'Record ID': 'LANGAR1', 'Meal / bhandara name': 'Gurdwara Test Langar', 'Location / address': 'Gurdwara Test, Central Delhi' }]);
    expect(dual.ready_to_import_rows[0]).toMatchObject({ category: 'langar', serving_start_time_2: '18:30' });
    const single = await dryRows([{ ...baseRow, 'Record ID': 'BHAN1', 'Meal / bhandara name': 'Test Venue Temple Bhandara', 'Location / address': 'Test Venue Temple, Central Delhi', 'Meal serving window (IST)': '12:00-15:00' }]);
    expect(single.ready_to_import_rows[0]).toMatchObject({ category: 'bhandara', serving_start_time: '12:00', serving_end_time: '15:00', serving_start_time_2: null });
  });
  it('requires source-backed one-time event timestamps instead of fabricating dates', async () => {
    const base = { ...baseRow, 'Meal / bhandara name': 'Test Venue Temple Bhandara', 'Location / address': 'Test Venue Temple, Central Delhi', Recurrence: 'One-time', 'Meal serving window (IST)': '12:00-15:00' };
    const missingDate = await dryRows([base]);
    expect(missingDate.ready_to_import).toBe(0);
    expect(missingDate.manual_review_reason_breakdown.missing_one_time_event_datetime).toBe(1);
    const dated = await dryRows([{ ...base, 'Event date': '2026-10-10' }]);
    expect(dated.ready_to_import_rows[0]).toMatchObject({
      recurring: false, weekdays: [], starts_at: '2026-10-10T12:00:00+05:30',
      ends_at: '2026-10-10T15:00:00+05:30', serving_start_time: null,
    });
  });
  it('rejects oversized provenance rather than cutting away material limitations', async () => {
    const limitation = 'Current operation not confirmed. '.repeat(150);
    const report = await dryRows([{ ...baseRow, 'Unverified fields / limitations': limitation }]);
    expect(report.ready_to_import).toBe(0);
    expect(report.manual_review_reason_breakdown.required_schema_fields).toBe(1);
    expect(report.rejected[0].source_values.unverified_fields_limitations).toBe(limitation.trim());
  });
  it('keeps missing time and PIN informational but rejects missing required source fields', async () => {
    const report = await dryRows([
      { ...baseRow, 'Record ID': 'A', 'Meal serving window (IST)': 'Not published / not verified' },
      { ...baseRow, 'Record ID': 'B', 'Meal / bhandara name': 'Gurdwara Test Langar', 'Location / address': 'Gurdwara Test, Central Delhi' },
      { ...baseRow, 'Record ID': 'C', 'Meal / bhandara name': 'Temple Bhandara', 'Basic menu': '' },
    ], '');
    expect(report.ready_to_import).toBe(2);
    expect(report.manual_review).toBe(1);
    expect(report.missing_postal_code).toBe(3);
    expect(report.serving_time_unverified).toBe(1);
    expect(report.ready_to_import_rows[0]).toMatchObject({ postal_code: null, serving_start_time: null, serving_end_time: null });
    expect(report.ready_to_import_rows[0].description).toContain('Current vendor and operation not confirmed.');
    expect(report.manual_review_reason_breakdown.missing_postal_code).toBeUndefined();
    expect(report.manual_review_reason_breakdown.required_schema_fields).toBeGreaterThan(0);
  });
  it('keeps unverified recurring weekdays unknown and preserves exact known weekdays', async () => {
    const unknown = await dryRows([{ ...baseRow, 'Record ID': 'LANGAR-UNKNOWN', 'Meal / bhandara name': 'Gurdwara Test Langar', 'Location / address': 'Gurdwara Test, Central Delhi', Recurrence: 'Recurring langar; daily schedule not confirmed', 'Meal serving window (IST)': 'Not published / not verified' }], '');
    expect(unknown.ready_to_import).toBe(1);
    expect(unknown.weekdays_unverified).toBe(1);
    expect(unknown.serving_time_unverified).toBe(1);
    expect(unknown.ready_to_import_rows[0]).toMatchObject({ category: 'langar', weekdays: [], postal_code: null, serving_start_time: null });
    const known = await dryRows([{ ...baseRow, Recurrence: 'Every Tuesday, Friday and Sunday' }]);
    expect(known.ready_to_import_rows[0].weekdays).toEqual([0, 2, 5]);
  });
  it('derives a source-named venue and keeps unsupported seasonal, mobile, and unsafe locations in review', async () => {
    const venue = await dryRows([{ ...baseRow, 'Meal / bhandara name': 'ISKCON Punjabi Bagh Sunday Love Feast', 'Location / address': '41/77 Srila Prabhupada Marg, West Punjabi Bagh, New Delhi 110026', Recurrence: 'Every Sunday', 'Meal serving window (IST)': 'Evening; free dinner after Sunday class' }]);
    expect(venue.ready_to_import_rows[0]).toMatchObject({ category: 'community-meal', venue: 'Iskcon Punjabi Bagh', serving_start_time: null });
    const seasonal = await dryRows([{ ...baseRow, 'Meal / bhandara name': 'Chhattarpur Mandir Navratra langar', Recurrence: 'Annual Chaitra and Sharad Navratras; daily during each celebration', 'Meal serving window (IST)': 'Daytime and evening during Navratras' }]);
    expect(seasonal.manual_review_reason_breakdown.unsupported_recurrence).toBe(1);
    const mobile = await dryRows([{ ...baseRow, 'Meal / bhandara name': 'Shirdi Sai Rasoi daily bhandara distribution', 'Location / address': 'Mobile / planned distribution in Delhi; exact current collection points not confirmed' }]);
    expect(mobile.manual_review_reason_breakdown.mobile_or_changing_site).toBe(1);
    const unsafe = await dryRows([baseRow], '', [], async () => null);
    expect(unsafe.manual_review_reason_breakdown.excluded_bad_geocode).toBe(1);
    const timeout = await dryRows([baseRow], '', [], async () => { throw new Error('fetch failed'); });
    expect(timeout.manual_review_reason_breakdown.geocoding_error).toBe(1);
    expect(timeout.manual_review_reason_breakdown.excluded_bad_geocode).toBeUndefined();
    const outside = await dryRows([baseRow], '', [], async () => ({ latitude: 28.4, longitude: 77.1, state: 'Haryana', country: 'India', provider: 'geoapify' }));
    expect(outside.manual_review_reason_breakdown.geocode_outside_delhi).toBe(1);
  });
  it('handles workbook duplicates and existing database duplicates without crashing', async () => {
    const duplicate = await dryRows([baseRow, { ...baseRow, 'Record ID': 'TEST02' }]);
    expect(duplicate.workbook_duplicates).toBe(1);
    expect(duplicate.ready_to_import).toBe(1);
    const existing = await dryRows([baseRow], '110001', [{ title: 'Atal Canteen - Test Venue', address: 'Test Venue, Central Delhi', city: 'New Delhi' }]);
    expect(existing.existing_database_duplicates).toBe(1);
    expect(existing.skipped_existing).toBe(1);
    expect(existing.ready_to_import).toBe(0);
  });
  it('reads DATABASE_URL from .env.local before validating apply prerequisites', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'bhandara-import-test-'));
    const previous = process.env.DATABASE_URL;
    try {
      delete process.env.DATABASE_URL;
      expect(() => requireApplyDatabaseUrl(cwd)).toThrow(/DATABASE_URL/);
      fs.writeFileSync(path.join(cwd, '.env.local'), 'DATABASE_URL=postgres://example.invalid/test\n');
      expect(requireApplyDatabaseUrl(cwd)).toBe('postgres://example.invalid/test');
    } finally {
      if (previous === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = previous;
      if (!cwd.startsWith(path.join(os.tmpdir(), 'bhandara-import-test-'))) throw new Error('Unsafe fixture path');
      fs.rmSync(cwd, { recursive: true, force: true });
    }
  });
  it('requires exactly one verified contributor, writes pending only, and is idempotent', async () => {
    await expect(applyCandidates(fakeClient({ contributorRows: [] }), [candidate()])).rejects.toThrow(/Exactly one verified/);
    await expect(applyCandidates(fakeClient({ contributorRows: [{ id: randomUUID() }, { id: randomUUID() }] }), [candidate()])).rejects.toThrow(/Exactly one verified/);
    const client = fakeClient();
    const first = await applyCandidates(client, [candidate()]);
    expect(Object.values(first.imported)).toHaveLength(1);
    expect(Object.values(first.imported)[0]).toMatch(/^[0-9a-f-]{36}$/i);
    const insert = client.calls.find((call) => call.sql.startsWith('insert into public.bhandaras'));
    expect(insert?.sql).toContain('status');
    expect(insert?.sql).not.toMatch(/approved_by|approved_at|moderation_actions/);
    expect(insert?.params?.at(-1)).toBe('pending');
    expect(insert?.params?.[0]).toBeTruthy();
    expect(client.calls.at(-1)?.sql).toBe('COMMIT');
    const second = await applyCandidates(client, [candidate()]);
    expect(second.imported).toEqual({});
    expect(second.skipped).toHaveLength(1);
  });
  it('keeps unknown details NULL and still inserts only a pending moderation candidate', async () => {
    const client = fakeClient();
    const unknown = { ...candidate(), postal_code: null, weekdays: [], serving_start_time: null, serving_end_time: null, serving_start_time_2: null, serving_end_time_2: null };
    const result = await applyCandidates(client, [unknown]);
    expect(Object.values(result.imported)).toHaveLength(1);
    const insert = client.calls.find((call) => call.sql.startsWith('insert into public.bhandaras'));
    expect(insert?.params).toContain(null);
    expect(insert?.params?.at(-1)).toBe('pending');
    expect(insert?.sql).not.toMatch(/approved_by|approved_at|moderation_actions/);
    expect(client.calls.at(-1)?.sql).toBe('COMMIT');
  });
  it('aborts on duplicate-query or insert failure and never reports UUIDs before COMMIT', async () => {
    const queryFailure = fakeClient({ failQuery: 'select title,address,city' });
    await expect(applyCandidates(queryFailure, [candidate()])).rejects.toThrow('query failed');
    expect(queryFailure.calls.at(-1)?.sql).toBe('ROLLBACK');
    const insertFailure = fakeClient({ failQuery: 'insert into public.bhandaras' });
    await expect(applyCandidates(insertFailure, [candidate()])).rejects.toThrow('query failed');
    expect(insertFailure.calls.at(-1)?.sql).toBe('ROLLBACK');
    expect(insertFailure.calls.some((call) => call.sql === 'COMMIT')).toBe(false);
    const commitFailure = fakeClient({ failCommit: true });
    await expect(applyCandidates(commitFailure, [candidate()])).rejects.toThrow('commit failed');
    expect(commitFailure.calls.at(-1)?.sql).toBe('ROLLBACK');
  });
});

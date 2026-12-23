// The Library's licence figures: a mixed collection is not an unrecorded one, and a wing's card gives both measures.
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { licenceKeyOf } from '@/components/islands/SourceCards';
import { LicenceBreakdown } from '@/components/islands/LibraryHome';

describe('a source filed under many licences', () => {
  it('reads as set book by book, and only a source with no licence reads as not recorded', () => {
    expect(licenceKeyOf({ licence_posture: 'unprovenanced', licence: 'per book: Apache-2.0 (oasst2), CC BY-SA 3.0 (Dolly)' })).toBe('per_book');
    expect(licenceKeyOf({ licence_posture: 'unprovenanced', licence: 'per volume; the API gives metadata' })).toBe('unprovenanced');
    expect(licenceKeyOf({ licence_posture: 'non_commercial', licence: 'per book: CC BY-NC' })).toBe('non_commercial');
    expect(licenceKeyOf({ licence_posture: undefined, licence: '' })).toBe('unprovenanced');
  });
});

describe('the licence breakdown', () => {
  const labels = { free: 'Free for any use', credit: 'Commercial, with credit', noncommercial: 'Non-commercial only', unrecorded: 'Licence not recorded' };
  const mix = { free: 1680, credit: 2411, noncommercial: 315245, unrecorded: 0 };
  const chars = { free: 855362396, credit: 1760301216, noncommercial: 284707630, unrecorded: 0 };

  it('gives every licence its share of books and of words', () => {
    const { unmount } = render(<LicenceBreakdown mix={mix} chars={chars} labels={labels} of="Character" />);
    const row = screen.getByRole('row', { name: /Non-commercial only/ });
    expect(within(row).getAllByRole('cell').map((c) => c.textContent)).toEqual(['98.7% 315,245', '9.8% 49.9M']);
    expect(screen.getAllByRole('row')).toHaveLength(5);
    unmount();
  });

  it('shows books alone when the tree has no word split', () => {
    const { unmount } = render(<LicenceBreakdown mix={mix} labels={labels} of="Character" />);
    expect(screen.queryByRole('columnheader', { name: 'Words' })).toBeNull();
    unmount();
  });
});

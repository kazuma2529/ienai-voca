import { fireEvent, render, screen } from '@testing-library/react-native';

import { SegmentedControl } from '@/components/segmented-control';

it('announces selection and changes tabs', () => {
  const onChange = jest.fn();
  render(
    <SegmentedControl
      accessibilityLabel="単語の絞り込み"
      value="all"
      onChange={onChange}
      items={[
        { label: 'すべて', value: 'all', count: 3 },
        { label: '苦手', value: 'difficult', count: 1 },
      ]}
    />,
  );
  expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('すべて 3');
  fireEvent.press(screen.getByText('苦手 1'));
  expect(onChange).toHaveBeenCalledWith('difficult');
});

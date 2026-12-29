import { observer } from 'mobx-react-lite';
import { useStores } from '@/hooks/useStores';
import { UNITS } from '@/utils/units';
import { Select } from './ui/Select';

/** Chooses the unit that lengths are shown and typed in. Sits in a panel's header without making it taller. */
export const UnitSelect = observer(function UnitSelect() {
  const { workspace } = useStores();
  return (
    <Select
      label="Units"
      hideLabel
      value={workspace.displayUnit}
      options={UNITS}
      onChange={workspace.setDisplayUnit}
      className="-my-1.5 shrink-0"
    />
  );
});

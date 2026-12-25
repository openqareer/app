// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { mount, type Mounted } from '../kit/testDom';
import { MonthField } from './MonthField';

let view: Mounted;
afterEach(() => view.unmount());

it('идущий период: в выключенном поле одно слово, оно не переносится на 390', () => {
  view = mount(<MonthField id="end" label="Окончание" value="" onChange={() => {}} disabled />);
  expect(view.container.querySelector('button#end')!.textContent).toBe('сейчас');
});

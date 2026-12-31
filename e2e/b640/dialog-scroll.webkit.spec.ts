import { test } from '../fixtures/test';
import { dialogScrollTests } from './dialogScrollFixture';

// Колеса мыши в мобильном WebKit у Playwright нет: на 390 проверяем узкое окно без касаний.
test.use({ browserName: 'webkit', isMobile: false, hasTouch: false });

dialogScrollTests();

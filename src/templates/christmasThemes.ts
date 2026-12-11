export { ALL_THEMES, getThemeById, getThemesByCategory } from './allThemes';
import { ALL_THEMES } from './allThemes';

export const CHRISTMAS_THEMES = ALL_THEMES.filter((t) => t.category === 'christmas');

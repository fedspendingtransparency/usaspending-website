import { setProjectAnnotations } from '@storybook/react-vite';
import * as a11yAddonAnnotations from '@storybook/addon-a11y/preview';
import * as projectAnnotations from './preview';

// Applies the Storybook preview config (parameters, decorators) to stories run as vitest tests.
setProjectAnnotations([a11yAddonAnnotations, projectAnnotations]);

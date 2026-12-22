/**
 * The mark on a grid of 64: a viewfinder corner around a thumbnail, which together read as an F.
 * The app, the icons and the logo files are all drawn from these shapes.
 */
export const BRACKET_PATH = 'M8 6h48v11H19v41H8z';
export const FRAME = { x: 24, y: 22, width: 32, height: 18, rx: 1.5 } as const;

/** The thumbnail is always amber, the color that means "yours" throughout FeedLens. */
export const AMBER = '#e8a33d';

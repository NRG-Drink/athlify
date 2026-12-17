/**
 * The skewed gradient bar under the active item of a horizontal row, such as the navigation or tabs
 * (ADR-005). Used as `_after` of a positioned item, which raises the opacity when it is active.
 */
export const indicatorBar = {
  content: '""',
  position: 'absolute',
  insetX: '2',
  bottom: '-1px',
  h: '1',
  bgImage: 'indicator',
  transform: 'skewX(-20deg)',
  opacity: 0,
  transitionProperty: 'opacity',
  transitionDuration: '150ms',
  transitionTimingFunction: 'ease-out',
  _motionReduce: { transition: 'none' },
} as const

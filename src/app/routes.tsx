import type { RouteObject } from 'react-router'
import { Layout } from './Layout'
import { Root } from './Root'
import { RouteError } from './RouteError'
import { RouteLoading } from './RouteLoading'

/**
 * All routes. Each page is code-split via `lazy` (its module exports `Component`).
 * Lesson and projection screens are full-screen, without the top bar and bottom nav.
 */
export const routes: RouteObject[] = [
  {
    element: <Root />,
    errorElement: <RouteError />,
    hydrateFallbackElement: <RouteLoading />,
    children: [
      {
        element: <Layout />,
        children: [
          { index: true, lazy: () => import('./routes/Home') },
          { path: 'instrument/:id', lazy: () => import('./routes/LessonMap') },
          { path: 'explore/:instrument', lazy: () => import('./routes/Explore') },
          { path: 'scores', lazy: () => import('./routes/Scores') },
          { path: 'scores/:id', lazy: () => import('./routes/Score') },
          { path: 'tuner', lazy: () => import('./routes/Tuner') },
          { path: 'settings', lazy: () => import('./routes/Settings') },
          { path: 'despre', lazy: () => import('./routes/Privacy') },
        ],
      },
      { path: 'lesson/:instrument/:lessonId', lazy: () => import('./routes/Lesson') },
      { path: 'streak', lazy: () => import('./routes/Streak') },
      { path: 'badges', lazy: () => import('./routes/Badges') },
      { path: 'projection/:id', lazy: () => import('./routes/Projection') },
      // The component galleries exist only in development builds (tree-shaken in production).
      ...(import.meta.env.DEV
        ? [
            { path: 'dev/ui', lazy: () => import('./routes/dev/UiGallery') },
            { path: 'dev/instruments', lazy: () => import('./routes/dev/InstrumentsGallery') },
            { path: 'dev/result', lazy: () => import('./routes/dev/ResultDemo') },
            { path: 'dev/mic', lazy: () => import('./routes/dev/MicDebug') },
          ]
        : []),
      { path: '*', lazy: () => import('./routes/NotFound') },
    ],
  },
]

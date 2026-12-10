# Performance

The long lists — the exercise library and workout history — render through `FlatList`, so off-screen rows are not mounted. Exercise rows are memoized. Progress and meal photos use `expo-image` with `memory-disk` caching.

Startup marks are recorded in `src/features/perf/startup.ts` and shown on About. `module` is when the module loaded. `ready` is when the local database and profile are available. There is no hosted load test in this repo. The security migration adds indexes on food entries, workouts, posts, and sets for the queries the phone makes after sign-in.

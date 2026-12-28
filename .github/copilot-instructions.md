# Repository guidance

## Stack and commands

- This is an Expo/React Native/TypeScript app. The package manager is npm; use `npm install` for dependencies and `npm start` or `npx expo start` for Metro.
- Platform launchers: `npm run android`, `npm run ios`, and `npm run web`.
- Clear Metro's cache with `npx expo start --clear`.
- TypeScript check: `npx tsc --noEmit`. This is the available compile check; there is no package-script equivalent.
- The repository currently has no lint script, test script, or Jest/Detox configuration. Do not report a test suite as passing unless one is added and run; for a single test, Jest would be used with `npx jest <test-file> --runInBand` only after Jest is configured.
- Expo configuration is in `app.json`; native plugins currently include localization, SQLite, and fonts.

The baseline `npx tsc --noEmit` currently reports existing errors in `src/screens/EventsScreen.tsx`, `src/screens/FamilyTreeScreen.tsx`, and `src/screens/ProfileScreen.tsx`. Preserve or improve this baseline, rather than assuming a clean type check.

## Architecture

- `App.tsx` owns the top-level React Native Paper provider, navigation container, bottom tabs, headers, and tab icons.
- Bottom tabs are `FamilyMembers`, `FamilyTree`, `Relationships`, `Events`, and `Profile`.
- `src/screens/FamilyMembersStack.tsx` adds a native stack for member list, member detail, and add-member routes.
- Screen components are responsible for loading, local filtering/sorting, refresh state, and rendering. Shared cross-screen state has not been established; most screens call the API service directly.
- `src/services/ApiService.ts` exports a singleton Axios client with the backend base URL, an auth-token provider, and 401 session cleanup. Update API behavior in this service rather than creating separate Axios instances in screens.
- `src/auth/AuthContext.tsx` handles Keycloak OIDC Authorization Code + PKCE, stores token bundles with Expo SecureStore, restores/refreshes sessions, and connects bearer-token handling to `ApiService`. Auth config is supplied through `EXPO_PUBLIC_OIDC_ISSUER` and `EXPO_PUBLIC_OIDC_CLIENT_ID`.
- `src/auth/authorization.ts` reads Keycloak role claims and maps them to client-side UI permissions. These checks only control the interface; backend endpoints must enforce access and owner-level resource checks.
- `src/models/types.ts` contains domain interfaces and navigation param lists. Keep API payloads and route params typed here.
- `src/theme/theme.ts` defines React Native Paper light and dark themes.
- `src/i18n/i18n.ts` uses `i18n-js` with English and partial Zulu dictionaries. Locale selection falls back to English.

## API and data conventions

- The API service methods are the only current backend integration layer. Calls use `/api/family-members`, `/api/family-relationships`, and `/api/family-events`.
- OAuth tokens are stored in Expo SecureStore and attached as `Authorization: Bearer <token>` by the API service. Do not move credentials or refresh tokens to AsyncStorage.
- Response shapes are not uniform:
  - Member lists return `FamilyMember[]`.
  - Relationship and event list methods return `FamilyRelationship[]` and `FamilyEvent[]`.
  - Read each service method before changing a screen's response handling.
- Domain IDs are numeric and optional in the shared interfaces (`id?: number`). When navigating or using a key, preserve an explicit ID guard or non-null assertion only after the data has been loaded.
- Dates are API strings; forms use `YYYY-MM-DD` text input for birth dates. Keep date parsing guarded because optional date fields are not guaranteed.
- Relationship types and event types are uppercase backend values (for example `CHILD`, `SPOUSE`, `BIRTH`, `MARRIAGE`). Map display labels and colors/icons through the existing screen-local dictionaries.

## Navigation and UI conventions

- Import shared navigation parameter types from `src/models/types.ts` and use `NativeStackNavigationProp` or `RouteProp` instead of untyped route objects.
- Use React Native Paper components and `StyleSheet.create` for screen UI. The app is built around `Card`, `List`, `FAB`, `Chip`, `TextInput`, and `ActivityIndicator`.
- Tab and screen labels go through `i18n.t(...)`; add translation keys to `src/i18n/i18n.ts` when introducing user-visible text.
- Loading screens use `ActivityIndicator`; list screens use `RefreshControl` and expose `refreshing` state.
- Mutations should set a saving state, surface failures with `Alert.alert` and the existing i18n error keys, and navigate back or refresh only after success.
- `react-native-svg` is used for the family tree visualization. Tree layout is local screen logic; relationship records drive roots, children, spouses, and coordinates.

## Strict TypeScript details

- `tsconfig.json` enables strict, `noUncheckedIndexedAccess`, and `exactOptionalPropertyTypes`.
- Avoid assigning `undefined` into optional properties; construct objects by spreading only populated optional fields, as `AddFamilyMemberScreen` does.
- Several feature placeholders remain explicitly: member detail, relationship/event creation, profile cache/data actions, app sharing/rating, and family-tree zoom/share controls. Do not present these placeholder dialogs or TODO paths as completed features.

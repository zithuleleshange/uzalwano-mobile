# Uzalo Mobile App

A React Native mobile application for the Uzalo family genealogy system, built with Expo and TypeScript.

## Features

- **Family Members Management**: View, search, and manage family members
- **Family Tree Visualization**: Interactive family tree with zoom and pan capabilities
- **Relationships Tracking**: Manage and display family relationships
- **Events Timeline**: Track important family events and milestones
- **Multi-language Support**: English and Zulu language support
- **Offline Mode**: Work offline and sync when connected
- **Cross-platform**: iOS and Android support via Expo

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Expo CLI
- Backend server running (see main project README)

## Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Install Expo CLI globally:**
   ```bash
   npm install -g @expo/cli
   ```

3. **Configure API endpoint:**
   Set `EXPO_PUBLIC_API_URL` in `.env` to the backend base URL, preserving any service prefix and omitting the final `/api` route. For example:
   ```env
   EXPO_PUBLIC_API_URL=https://uzalwano-dev.zee-is.com/uzalwano-service/uzalo
   ```
   For a physical phone, use a backend host reachable from the phone, such as your computer's LAN IP or a current tunnel URL. The backend must be running and expose `/api/family-members`.

4. **Configure Keycloak sign-in:**
   Copy `.env.example` to `.env` and set `EXPO_PUBLIC_OIDC_ISSUER` to the Keycloak realm issuer URL and `EXPO_PUBLIC_OIDC_CLIENT_ID` to the public mobile client ID. Do not add a client secret to the app.

   Configure the Keycloak client as a public client with Authorization Code flow and PKCE (S256), allow the redirect URI shown on the sign-in screen, and include the `viewer`, `owner`, `editor`, and `admin` roles in the access token.

   OAuth token storage requires a native app built with the installed Expo SDK and SecureStore version; Expo Go may not include a compatible native module. On macOS with Xcode, build/install the development app with `npx expo run:ios --device`, then start Metro with `npx expo start --dev-client`. The app scheme is `uzalwano`; register the redirect URI displayed on the sign-in screen.

   The app reads roles from Keycloak's `realm_access.roles` and `resource_access.*.roles` claims. It hides member creation for viewers. The API remains responsible for enforcing every permission and for restricting owners to their own records; client-side role checks are only a UI convenience.

   On web, tokens are held in memory only and are cleared when the page reloads; users must sign in again. Native apps use Expo SecureStore.

5. **Start the development server:**
   ```bash
   npx expo start
   ```

## Running the App

### Development Mode
```bash
npx expo start
```

Restart Expo after changing `.env` so the new API URL is bundled.

This will start the Expo development server. You can then:
- Press `i` to open iOS simulator (macOS only)
- Press `a` to open Android emulator
- Scan QR code with Expo Go app on your phone

### Production Build

1. **Build for production:**
   ```bash
   npx expo build:android
   # or
   npx expo build:ios
   ```

2. **Submit to stores:**
   Follow Expo's submission guides for App Store and Google Play.

## Project Structure

```
src/
├── components/          # Reusable UI components
├── screens/            # Main app screens
│   ├── FamilyMembersScreen.tsx
│   ├── FamilyTreeScreen.tsx
│   ├── RelationshipsScreen.tsx
│   ├── EventsScreen.tsx
│   └── ProfileScreen.tsx
├── services/           # API services and utilities
│   └── ApiService.ts
├── models/             # TypeScript type definitions
│   └── types.ts
├── theme/              # App theming
│   └── theme.ts
├── i18n/               # Internationalization
│   └── i18n.ts
└── utils/              # Utility functions
```

## Key Dependencies

- **React Native**: Core framework
- **Expo**: Development platform and native modules
- **React Navigation**: Navigation between screens
- **React Native Paper**: Material Design components
- **Axios**: HTTP client for API calls
- **i18n-js**: Internationalization
- **React Native SVG**: Vector graphics for family tree
- **Expo SecureStore**: Encrypted local storage for OAuth tokens
- **Expo AuthSession**: OpenID Connect sign-in with PKCE

## API Integration

The app communicates with the Uzalo backend API. Key endpoints used:

- `GET /api/family-members` - Retrieve family members
- `GET /api/family-relationships` - Retrieve relationships
- `GET /api/family-events` - Retrieve events
- `POST /api/family-members` - Create new family member
- `PUT /api/family-members/{id}` - Update family member
- `DELETE /api/family-members/{id}` - Delete family member

## Features in Detail

### Family Members Screen
- List view of all family members
- Search and filter by gender
- Pull-to-refresh functionality
- Add new members (FAB button)

### Family Tree Screen
- SVG-based interactive family tree
- Zoom and pan controls
- Spouse and children relationships
- Tap to select members
- Export/share functionality (planned)

### Relationships Screen
- Display all family relationships
- Filter by relationship type
- Validation status indicators
- Add new relationships (planned)

### Events Screen
- Timeline of family events
- Filter by event type
- Color-coded event categories
- Add new events (planned)

### Profile Screen
- User settings and preferences
- App information and version
- Data export/import options
- Support and help links

## Internationalization

The app supports multiple languages:
- English (en)
- Zulu (zu) - partial implementation

To add new languages or complete Zulu translations, update `src/i18n/i18n.ts`.

## Offline Support

The app includes offline capabilities:
- Local data storage with AsyncStorage
- Offline mode toggle in settings
- Automatic sync when online
- Conflict resolution (planned)

## Development Guidelines

### Code Style
- TypeScript strict mode enabled
- ESLint configuration
- Prettier code formatting
- Component-based architecture

### State Management
- React hooks for local state
- Context API for global state (planned)
- Redux Toolkit (future consideration)

### Testing
- Jest for unit tests
- React Native Testing Library
- Detox for E2E tests (planned)

## Troubleshooting

### Common Issues

1. **Metro bundler issues:**
   ```bash
   npx expo start --clear
   ```

2. **Cache issues:**
   ```bash
   npx expo r -c
   ```

3. **Dependency issues:**
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

### Backend Connection Issues
- Ensure backend server is running
- Check API base URL in ApiService.ts
- Verify CORS settings on backend
- Check network connectivity

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is part of the Uzalo genealogy system. See main project LICENSE file.

## Support

For support and questions:
- Create an issue on GitHub
- Contact the development team
- Check the help center in the app
Development Log
Date: 2024-10-26
Phase 1: Project Setup and UI Scaffolding
This initial phase focused on setting up the project environment, installing core dependencies, and building the static user interface for the authentication flow based on the provided designs.
Milestone 1: Project Initialization
Action: Initialized a new React Native project named subscriber-app using the Expo CLI.
Template: Used the blank-typescript template to ensure a clean setup with TypeScript support from the start.
Outcome: A foundational Expo project structure was successfully created.
Milestone 2: Core Dependency Installation
Action: Installed essential libraries for the application's functionality.
Dependencies Added:
@supabase/supabase-js: The official JavaScript client for Supabase.
react-native-url-polyfill: A required polyfill for Supabase to function correctly in a React Native environment.
@react-native-async-storage/async-storage: For persisting user authentication sessions securely on the device.
@tanstack/react-query: A powerful library for managing server state, which will be used for fetching and caching data from Supabase.
Milestone 3: Web Environment Configuration
Issue: The initial attempt to run the application on the web (npm start then w) failed due to missing web-specific dependencies.
Resolution: Installed react-dom and react-native-web using the npx expo install command. This command is crucial as it ensures the installed versions are fully compatible with the project's Expo SDK version, preventing potential conflicts.
Outcome: The application now successfully launches and runs in a web browser for testing and development.
Milestone 4: UI and Navigation Implementation
Project Structure:
Created a src/screens directory to organize UI components logically.
This structure separates the screen-level components from other logic, improving maintainability.
Navigation:
Installed and configured the React Navigation library (@react-navigation/native-stack).
The main App.tsx was refactored to act as the navigation container.
A StackNavigator was implemented to manage the authentication flow, with the default header hidden for a custom UI experience.
Screen Development:
SignInScreen.tsx: Created a new component that visually replicates the provided "Login" UI mockup. It includes all necessary fields (Email, Password) and navigation links.
SignUpScreen.tsx: Created a component that replicates the "Create an Account" UI mockup. This includes a custom-built checkbox component to handle the "accept terms and conditions" feature.
Initial Route: The SignInScreen has been set as the initial route, meaning it is the first screen a user sees when the app launches.
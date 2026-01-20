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

Phase 2: Authentication Logic and Core UI Implementation
Date: 2024-10-27
This phase focused on integrating the backend authentication service (Supabase), building the main user dashboard (Home Screen), and implementing the core navigation flow, including a side drawer menu.
Milestone 5: Supabase Authentication Integration
Action: Connected the SignInScreen and SignUpScreen components to the Supabase backend.
Credentials: Securely stored Supabase URL and Anon Key in a .env file, which is excluded from version control via .gitignore.
Supabase Client: Created a singleton Supabase client in src/lib/supabase.ts, configured with AsyncStorage for session persistence in React Native.
Functionality:
Sign Up: The handleSignUp function now calls supabase.auth.signUp. The user's chosen username is passed in the options.data field to be stored in the user's metadata.
Sign In: The handleSignIn function successfully authenticates users using supabase.auth.signInWithPassword.
Milestone 6: Application Flow and Session Management
Issue: On app startup, the HomeScreen would briefly appear before the SignInScreen, even for logged-out users. This was due to the asynchronous nature of checking the user's session.
Resolution:
Refactored App.tsx to include a loading state.
The app now displays a SplashScreen with an activity indicator while supabase.auth.getSession() resolves.
Once the session status is confirmed, the loading state is set to false, and the navigator correctly renders either the HomeScreen (for an active session) or the SignInScreen (for no session).
User Flow Correction: The sign-up process was updated to ensure that after a user creates an account, they are always programmatically navigated back to the SignInScreen to log in manually, matching the required user journey.
Milestone 7: Home Screen and Drawer Menu Implementation
Action: Created the HomeScreen.tsx component, which serves as the main dashboard after a user logs in.
Dynamic Data: The screen dynamically displays the user's name by retrieving it from session.user.user_metadata.username.
Drawer Menu:
A new reusable DrawerMenu.tsx component was created to serve as a side navigation menu.
The hamburger icon in the HomeScreen header now toggles the visibility of this drawer menu.
The "Sign Out" functionality was moved from the header icon into a dedicated "Logout" button within the drawer menu, providing a more intuitive user experience.
Milestone 8: UI Refinement and Finalization
Action: Performed a major UI overhaul on HomeScreen.tsx and DrawerMenu.tsx to precisely match the provided design mockups.
Changes:
Updated color palette, component dimensions, and layout spacing.
Corrected the bottom navigation bar styling, ensuring the active tab ("Home") is visually highlighted.
Replaced placeholder icons in the drawer menu with the correct assets as specified.
The user has provided the final polished code, which has been integrated and is now considered the new baseline for the home screen and drawer UI.

Phase 3: Core Feature Implementation & UI Refactoring
Date: 2024-10-28
This phase focused on implementing one of the most critical subscriber features: the ability to search and filter for chit schemes. It also involved a significant architectural refactor of the HomeScreen to support tab-based navigation.
Milestone 9: Scheme Discovery Feature (Search & Filter)
Database Policy: Implemented a new Row Level Security (RLS) policy on the public.schemes table. This policy grants read-only (SELECT) access to all authenticated users, allowing subscribers to view available chit schemes.
Search Screen (SearchSchemesScreen.tsx):
A new screen component was created to serve as the primary interface for scheme discovery.
Implemented a search bar that queries the Supabase database in real-time. A debounce hook was used to prevent excessive API calls, ensuring a smooth user experience by only triggering a search after the user stops typing.
The search logic performs an ilike text search on the scheme name column.
Filter Modal (FilterModal.tsx):
A reusable modal component was developed to handle advanced filtering.
The UI allows users to filter schemes by Chit Value (exact match) and Duration (pre-defined options).
The modal includes "Apply" and "Clear" functionality, which updates the filter state in the parent SearchSchemesScreen and re-triggers the database query.
Milestone 10: HomeScreen Architectural Refactor for Tab Navigation
State Management: The HomeScreen was refactored from a static view into a dynamic container. A new state variable, activeTab, was introduced to manage which view is currently visible.
Conditional Rendering: The component now uses a switch statement (renderContent function) to conditionally render the appropriate child component (Dashboard, SearchSchemesScreen, or placeholders for future screens) based on the value of activeTab.
Interactive Tab Bar:
The TabIcon component was enhanced to accept an onPress prop, making the navigation bar interactive.
Each icon in the tab bar now updates the activeTab state when pressed.
Visual feedback was implemented to highlight the currently active tab with a distinct color, providing a clear user interface.
Milestone 11: UI Update and Future Scaffolding
Action: The "Chat" tab was officially replaced with an "investments" tab in the bottom navigation bar, as per the updated project requirements.
Outcome: This change correctly sets up the user-facing navigation for the upcoming feature where subscribers will be able to view details of the chit funds they have joined. A placeholder view has been linked to this tab.

Phase 4: Core Subscriber Journey & Feature Implementation
Date: 2026-01-11
This phase focused on building the complete lifecycle for a subscriber's interaction with a chit scheme, from application to viewing their active investments and upcoming auctions. It also included a major navigation refactor and several critical bug fixes.
Milestone 12: Scheme Application Flow
Database Schema:
Added a kyc_status column to the app_subscribers table to track user verification, defaulting to UNVERIFIED.
Created a new scheme_requests table to store all applications from subscribers to join schemes.
Implemented a custom SQL ENUM type (request_status) to ensure the status column in scheme_requests can only be 'SENT', 'APPROVED', or 'REJECTED'.
Established foreign key relationships and a unique constraint to prevent duplicate applications.
Application Logic:
The "Join" button on the SchemeDetailScreen is now functional.
The logic first checks the subscriber's kyc_status. If 'UNVERIFIED', it prompts the user to complete KYC.
If 'VERIFIED', it inserts a new record into the scheme_requests table with a status of 'SENT'.
Appropriate user feedback is provided via alerts for success, failure, or if an application already exists.
Milestone 13: Application Status Tracking (ApplicationsScreen)
UI Implementation:
A new ApplicationsScreen.tsx component was created to match the provided UI, showing a user's sent, accepted, and rejected applications.
The screen features a tabbed interface to filter applications based on their status.
Data Fetching: The screen fetches all of the current user's scheme requests and joins with the schemes table to display relevant details like the chit name and value.
Dynamic Status: The application cards are now dynamic, showing the correct status text and color-coded badge ('Pending', 'Approved', 'Rejected') based on the data retrieved from the database.
Milestone 14: "My Chits" (Investments) Section & Navigation Refactor
Architectural Shift: To ensure a persistent bottom navigation bar, the application's navigation was refactored. Screens like Applications and Investments are now managed as states within HomeScreen.tsx rather than separate routes in the main stack.
Investments Screen:
A new InvestmentsScreen.tsx was created. This screen fetches and displays only the schemes for which the user's join request has a status of 'APPROVED'.
The UI was built to match the "My Chits" design, with functional "View" and "Pay" buttons on each card.
Investment Detail Screen:
A new InvestmentDetailScreen.tsx was created to display in-depth information about a specific investment when the "View" button is tapped.
This screen was added to the main StackNavigator in App.tsx to allow it to be pushed on top of the HomeScreen, correctly hiding the bottom tab bar.
The UI was meticulously styled to match the detailed reference image, including all info boxes and status cards.
Milestone 15: E-Auction Feature
Database Update: An auction_starttime column was added to the schemes table to store the specific time of an auction.
UI Implementation: A new AuctionScreen.tsx was created to match the E-auction UI design.
Data Fetching: The screen implements a two-step query: first, it gets all schemes the user is approved for; second, it fetches the full details for those specific schemes.
Foreign Key Fix: Resolved a critical database error (Could not find a relationship between 'schemes' and 'app_subscribers') by backfilling an orphaned owner profile in the app_subscribers table and then successfully applying the correct foreign key constraint. This repaired the database integrity and unblocked the feature.
Milestone 16: Critical Bug Fixes & Final Polish
Crash Fix (Text strings must be rendered...): Resolved a fatal app crash that occurred when navigating to the InvestmentDetailScreen. The fix involved using the useIsFocused hook from React Navigation in HomeScreen.tsx to create a more robust method for conditionally hiding the tab bar.
Deprecation Fix: Addressed the SafeAreaView deprecation warning by updating all relevant files to import SafeAreaView from react-native-safe-area-context instead of react-native.
UI Consistency: Performed final styling adjustments on the InvestmentDetailScreen back button to ensure it matched the intended design.

Phase 5: Real-Time Auction and Lifecycle
Date: 2026-01-11
This phase focused on implementing the entire real-time auction lifecycle, from creating the live bidding environment to handling the auction's conclusion for both winners and non-winners. This involved significant database architecture, real-time subscriptions, and state management.
Milestone 17: Database Architecture for Live Auctions
Bids Table: Created the auction_bids table to store every bid in real-time. It includes foreign keys to schemes and app_subscribers, and stores the bid_amount.
Winners Table: Created the auction_winners table to create a permanent record of the winner for each auction, including scheme_id, winner_id, winning_amount, and the date/time.
Realtime Enabled: Explicitly enabled Supabase Realtime (WebSockets) on the auction_bids table by adding it to the supabase_realtime publication. This is the core mechanism that allows the app to receive live updates.
Security Policies: Implemented robust Row Level Security (RLS) policies on auction_bids, ensuring users can view all bids within an auction they belong to, but can only place bids for themselves.
Milestone 18: Live Auction Room Implementation (AuctionRoomScreen)
UI Development: A new AuctionRoomScreen.tsx was created, meticulously styled to match the reference UI. This includes the top info bar, a scrollable area for bids, and a bottom footer for placing bids.
Persistent Timer: The auction countdown timer logic was made persistent. It now calculates its initial state based on the auction's actual start time and duration from the database, ensuring the timer is synchronized for all users and does not reset if a user leaves and rejoins the screen.
Real-Time Bid Subscription:
The screen now establishes a real-time WebSocket connection to the auction_bids table via a Supabase Channel upon loading.
It subscribes to INSERT events, instantly receiving new bids placed by any participant.
The UI updates in real-time: new bids are added to the list, the "Current highest bid" in the info bar is updated, and the list automatically scrolls to the bottom to show the latest bid.
Milestone 19: Winner Determination and Post-Auction Flow
Automated Winner Logic:
An advanced PostgreSQL RPC function (finalize_auction) was created on the backend. This secure function is called by the app when the timer hits zero. It identifies the highest bidder, records them in the auction_winners table, and returns the winner's details.
The auction now ends automatically if a user bids the maximum amount (max_bid), providing a fast-paced conclusion.
Post-Auction Screens:
Created a new AuctionWinnerScreen.tsx to display a "Congratulations" message to the winning user.
Created a new AuctionLoserScreen.tsx to inform non-winners who won the auction and to display the date of the next likely auction.
Navigation Flow: The AuctionRoomScreen now correctly navigates the user to the appropriate end screen (AuctionWinner or AuctionLoser) based on the result from the finalize_auction function.
Milestone 20: Auction List Enhancements (AuctionScreen)
Stale Data Fix: Resolved a critical bug where the auction list would not show updated dates. The screen now uses the useIsFocused hook to automatically re-fetch data whenever the user navigates to it, and "Pull to Refresh" functionality was added.
"Auction Ended" State: The logic for the "Participate" button was made more intelligent. It now checks two conditions to determine if an auction is over:
If the current time has passed the auction's end time.
If a winner for that specific auction date already exists in the auction_winners table.
If an auction is over, the button now correctly displays "Auction Ended" and is disabled.
If an auction is over, the button now correctly displays "Auction Ended" and is disabled.

Phase 6: User Onboarding and Data Collection
Date: 2026-01-12
This phase focused on implementing the crucial data collection points in the user journey: the initial profile setup after a first-time login and the detailed application form required before joining a chit scheme.
Milestone 21: Post-Login Profile Setup
Database Schema: The app_subscribers table was extended by adding full_name and phone columns to store essential user information beyond the initial sign-up data. A database-level constraint was added to validate the phone number format.
UI Implementation: A new ProfileSetupScreen.tsx was created. This screen is presented to users immediately after their first successful login.
Conditional Navigation: The core navigation logic in App.tsx was significantly enhanced. It now performs a two-step check for logged-in users:
Does a valid session exist?
If yes, does the user's profile in app_subscribers have a full_name and phone?
This ensures all users are funneled through the profile setup screen until their basic information is complete, after which they are seamlessly directed to the main HomeScreen.
Milestone 22: Pre-Join Scheme Application Form
Database & Storage:
A comprehensive scheme_joining_details table was created to store all the required personal, identity, address, employment, and banking information for a scheme application.
Several custom SQL types (gender_enum, employment_status_enum, account_type_enum) were created to ensure data integrity.
A dedicated Supabase Storage bucket named joining_documents was created with strict RLS policies, allowing users to upload and view only their own documents in a secure folder structure.
UI & Functionality:
A new multi-part form screen, SchemeApplicationScreen.tsx, was built.
The screen fetches the user's most recent application details to pre-fill the form, allowing for quick re-application to new schemes.
Integrated expo-document-picker for file selection and @react-native-community/datetimepicker for a native date-of-birth selection experience.
Application Flow Integration: The "Join" button logic in SchemeDetailScreen.tsx was refactored. Instead of directly creating a scheme_request, it now navigates the user to the SchemeApplicationScreen after a successful KYC status check. The final submission of this form is what triggers the creation of the scheme_request record.
Phase 7: Database Migration and Finalization
Date: 2026-01-12
This phase addressed the critical task of migrating the entire application's schema to a new Supabase project which already contained a different version of the schemes table for an existing owner's web app. The primary goal was to harmonize the schemas without breaking the existing application.
Milestone 23: Schema Harmonization and Migration Plan
Analysis: The schemas of the schemes table from the old and new databases were compared, and key differences in column names were identified (duration vs. duration_months, total_members vs. members_count).
Strategy: A safe, additive-only migration strategy was formulated. This involved adding missing columns required by the subscriber app to the new schemes table, rather than altering or deleting existing ones.
Execution: A complete SQL script was created to run on the new database. This script added the missing columns (next_auction, auction_starttime, auction_duration) and created all other subscriber-specific tables (app_subscribers, scheme_requests, auction_bids, etc.).
Milestone 24: Data Integrity Fix and Relationship Finalization
Issue: A FOREIGN KEY violation error occurred when trying to link schemes.owner_id to app_subscribers.id. The root cause was that owner profiles, created before the new user trigger existed, were present in auth.users but not in app_subscribers.
Resolution: A data correction step was added to the migration script. This step programmatically finds all "orphan" owner records in the schemes table and backfills their corresponding profiles into the app_subscribers table by pulling data from auth.users.
Outcome: After the data was made consistent, all foreign key constraints were successfully applied. The essential handle_new_user trigger and finalize_auction RPC function were also created in the new database.
Milestone 25: Frontend Code Adaptation
Action: A thorough review of the entire React Native codebase was conducted.
Outcome: All references to the old column names were updated in four key files (SearchSchemesScreen.tsx, InvestmentDetailScreen.tsx, AuctionScreen.tsx, and ApplicationsScreen.tsx) to match the new database schema (duration -> duration_months, total_members -> members_count).
Phase 8: Final Polish and Security Lockdown
Date: 2026-01-12
Milestone 26: Dynamic Homepage Data
Functionality: The "No of chit funds invested in" card on the HomeScreen dashboard was made dynamic.
Implementation: The Dashboard component now fetches the count of all scheme_requests where the user's status is 'APPROVED' and displays this number, providing real-time, accurate information to the user.
Milestone 27: Consolidated Security Policies (RLS)
Action: A final, consolidated SQL script was created and executed to apply Row Level Security policies to every custom table in the database.
Outcome: The application is now fully secured at the database level. Each policy is carefully scoped to the current user's ID (auth.uid()) or their approved scheme memberships, ensuring that users can only create, view, or update their own data and cannot access the sensitive information of other users. This completes the security foundation for the subscriber app.
If an auction is over, the button now correctly displays "Auction Ended" and is disabled.


Model
Of course. The recent work has been a crucial phase of refactoring, bug-fixing, and harmonizing the database with your teammate's work. Capturing this in the dev log is essential.
Here is the complete development log entry summarizing all the progress since the last checkpoint.
Phase 9: Database Consolidation & Final Onboarding Polish
Date: 2026-01-13
This phase focused on a critical backend refactor to consolidate duplicated database tables and align the subscriber app's data model with the existing owner's web app. It also involved fixing several resulting bugs related to data integrity and security policies.
Milestone 28: Data Model Consolidation
Problem Identification: Discovered that two separate tables were being used for the same purpose: scheme_requests (in the subscriber app) and scheme_join_requests (in the owner's app). A similar duplication existed between scheme_joining_details and profiles. This created data silos and was unsustainable.
Strategy: A consolidation plan was executed to adopt the existing tables (profiles and scheme_join_requests) as the single source of truth for both applications.
Execution:
The SchemeApplicationScreen.tsx was completely refactored. Its logic was updated to fetch pre-fill data from the profiles table and, upon submission, update the user's single profiles record.
The handleSubmit function was then modified to create a new entry in the centralized scheme_join_requests table.
All other screens that depended on application status (ApplicationsScreen, InvestmentsScreen, AuctionScreen) were updated to query scheme_join_requests instead of the old scheme_requests table, using the correct status values (PENDING, ACCEPTED).
Milestone 29: Database Cleanup and RLS Refactoring
Dependency Error Resolution: Encountered a database error when attempting to DROP the old scheme_requests table. The error correctly identified that RLS policies on auction_bids and auction_winners still depended on it.
Safe Cleanup Procedure:
The dependent RLS policies were safely dropped and immediately recreated with identical logic pointing to the new scheme_join_requests table.
With all dependencies removed, the redundant scheme_requests and scheme_joining_details tables were successfully and safely dropped from the database.
RLS Conflict Resolution: Diagnosed and fixed a critical 403 Forbidden error that was preventing profile updates. The root cause was a conflict between multiple, overlapping RLS policies on the profiles table. The solution involved scripting a "clean slate" fix: dropping all existing policies on the table and applying a single, definitive set for SELECT and UPDATE, scoped correctly to auth.uid() = id.
Advanced RLS for Owners: The SELECT policy on the profiles table was upgraded to be role-aware. It now allows users to view their own profile OR allows users with the 'OWNER' role to view the profiles of subscribers who have applied to one of their schemes, enabling the owner's review process.
Milestone 30: Bug Fixing and Final Polish
Stale Session Fix: Resolved a critical bug where restarting the development server would cause the app to show the wrong screen due to a stale session token in local storage. The solution involved replacing the initial getSession() call in App.tsx with the more robust refreshSession(), which forces a network validation of the token on app startup.
Form Validation: Addressed a NOT-NULL constraint crash by implementing frontend validation in SchemeApplicationScreen.tsx. The handleSubmit function now checks for required fields (like full_name and phone) before attempting to send data to the database.
Auto-fill Correction: Fixed a bug where the "Same as Permanent Address" checkbox state was not being correctly initialized when the form was pre-filled with existing data. The useEffect hook was updated to check for address equality after fetching and setting the form data.

Phase 10: Final Consolidation, Bug Squashing, and Feature Completion
Date: 2026-01-13
This final, intensive phase focused on resolving deep-seated architectural conflicts between the subscriber app and the owner's web app. The primary goal was to achieve a single, unified database schema and ensure both applications could coexist and interact with the same data correctly and securely.
Milestone 28: User Experience and Logic Refinements
Duplicate Application Prevention: Implemented a critical user experience improvement in SchemeDetailScreen.tsx. Before navigating to the application form, the "Join" button logic now queries the scheme_join_requests table to check if the user has an existing 'ACCEPTED' or 'PENDING' request for that scheme, preventing duplicate applications and providing clear feedback to the user.
Data Synchronization Bug Fixes:
"Undefined Months" Error: Resolved a UI bug in SearchSchemesScreen.tsx where the duration was showing as "undefined". This was traced to a column name mismatch (duration vs. duration_months) after migrating to the new schemes table. The frontend code was updated to use the correct duration_months property.
Empty Investments Screen: Fixed a logical error in InvestmentsScreen.tsx where the "My Chits" list was empty. The component was incorrectly querying the scheme_enrollments table. The logic was corrected to fetch data from scheme_join_requests where the status is 'ACCEPTED', which is the true source of information for approved investments.
Dynamic Tenure Calculation: The InvestmentDetailScreen.tsx was updated to dynamically calculate the scheme's tenure. The formatDateRange helper function was rewritten to calculate the end date based on the start_date and duration_months from the database, as the end_date column was no longer available.
Milestone 29: Definitive Database Consolidation
Problem: Identified that the subscriber app and owner's app were using different tables for the same purpose (scheme_joining_details vs. profiles, scheme_requests vs. scheme_join_requests, and joining_documents bucket vs. documents bucket). This was the root cause of numerous data consistency and security issues.
Architectural Decision: A final decision was made to consolidate all data into the tables and buckets already used by the owner's app (profiles, scheme_join_requests, scheme_nominees, documents bucket) to create a single source of truth.
Frontend Refactor (SchemeApplicationScreen):
The entire component was refactored to align with the consolidated schema.
The useEffect hook for pre-filling data was updated to fetch from the profiles table.
The handleSubmit function was completely rewritten to perform a multi-step, transactional-like process:
Upload documents to the correct documents storage bucket with the specified folder structure (subscribers/ONLINE/...).
Insert a record for each uploaded file into the documents table.
Update the user's single row in the profiles table with all their personal and KYC information.
Insert a new record into the scheme_nominees table if nominee details were provided.
Finally, insert the record into the scheme_join_requests table to notify the owner.
Milestone 30: Critical RLS and Database Trigger Resolution
RLS Conflict ("Infinite Recursion"): Diagnosed and fixed a critical database error (Infinite recursion detected in policy for relation "profiles") that was blocking profile updates. The cause was a self-referencing SELECT policy. The solution was to create a SECURITY DEFINER helper function (get_my_role) to safely get the user's role without triggering the policy, thus breaking the loop.
Role Assignment on Sign-Up: Corrected a major flaw where the new user trigger was assigning the 'SUBSCRIBER' role to users signing up on the owner's app.
The SignUpScreen.tsx was updated to pass a signup_context: 'SUBSCRIBER_APP' field in the user metadata.
The handle_new_user SQL trigger was made intelligent, checking for this context to correctly assign either a 'SUBSCRIBER' or 'OWNER' role.
Final Security Lockdown: A final, consolidated SQL script was created and executed to apply robust, role-aware RLS policies to all tables, including profiles and the documents table/bucket . This ensures owners can see their applicants' details and documents, while subscribers can only see their own, perfecting the security model for both applications.
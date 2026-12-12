# 🍽️ Book My Table

> A **Location-Based Multi-Restaurant Discovery, 2D Floor Plan Reservation & Menu Pre-Ordering System** covering all **23 districts of West Bengal**, built with React 19 + Vite 8.

![Book My Table](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat&logo=vite)
![React Router](https://img.shields.io/badge/React_Router-7-CA4245?style=flat&logo=reactrouter)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-F7DF1E?style=flat&logo=javascript)
![License](https://img.shields.io/badge/License-MIT-green?style=flat)

---

## ✨ Features

### 👥 Customer Features
| Feature | Description |
|---------|-------------|
| 📍 **Location & District Discovery** | Covers all **23 districts of West Bengal** with locality/town filter chips (`Park Street`, `Salt Lake`, `Barasat`, `Madhyamgram`, `Siliguri`, `Durgapur`, etc.) |
| 🛰️ **Live GPS Nearby Search** | Uses Browser Geolocation + OpenStreetMap (`Nominatim` & `Overpass API`) to detect your locality and fetch real nearby restaurants with distance (`km`) |
| 🗺️ **Interactive 2D Floor Plan** | Visual dining hall layout (`Window & Terrace`, `Main Hall & Banquet`, `Private Dining`) with zone pills, capacity chairs, and coral highlight selection |
| 📅 **Smart Availability Search** | Filter tables by date, remaining local time slots, party size, and duration with overlap checking |
| 🛒 **Menu Cart & Pre-Ordering** | Add dishes with `+ / -` quantity steppers, order notes, automatic 18% GST calculation, instant table ordering, or optional pre-order during reservation |
| 🔍 **Booking Lookup & Self-Cancel** | Look up reservations across all restaurants by email and cancel pending/confirmed bookings |

### 🔧 Admin Features
| Feature | Description |
|---------|-------------|
| 🔒 **PIN-Protected Admin Routes** | Unified `AdminGuard` protecting `/admin`, `/admin/tables`, and `/admin/reservations` via `sessionStorage` (default PIN: `1234`) |
| 🏪 **Partner Restaurant Management** | Filter dashboard by restaurant, **Add** new partner restaurants (auto-provisioning 9 starter tables), and **Delete** restaurants with confirmation |
| 📊 **Dashboard KPIs** | Live metrics for today's bookings, pending confirmations, seated tables, occupancy rate, and platform quick stats |
| ➕ **Table & Floor Plan Manager** | Add, edit, and delete tables per restaurant; switch between grid and 2D floor plan views; toggle `available` / `occupied` / `maintenance` |
| 📋 **Reservation Workflow** | Filter by restaurant, search, status, and date; advance bookings (`Confirm → Seat → Complete`) with automatic table status sync; bulk-clear cancelled bookings |

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm 9+

### Installation

```bash
# 1. Navigate to the project
cd Book_my_table

# 2. Install dependencies
npm install

# 3. Start the dev server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 📁 Project Structure

```
Book_my_table/
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── context/
│   │   ├── appState.js                    # Context, ACTIONS constants, and useApp hook
│   │   └── AppContext.jsx                 # Global state provider (useReducer + localStorage)
│   ├── data/
│   │   └── initialData.js                 # 23 WB districts, 35 curated restaurants, tables, menu, seed bookings
│   ├── utils/
│   │   ├── helpers.js                     # Local date/time helpers, Haversine distance, availability & GST totals
│   │   └── nearbyLookup.js                # OpenStreetMap Nominatim reverse geocoding & Overpass nearby search
│   ├── components/
│   │   ├── AdminGuard.jsx                 # PIN protection wrapper for all /admin* routes
│   │   ├── Navbar.jsx / .css              # Deep navy navbar with location pill, cart badge & mobile drawer
│   │   ├── Modal.jsx                      # Reusable modal with backdrop
│   │   ├── Toast.jsx                      # Toast notification system
│   │   ├── StatusBadge.jsx                # Color-coded status pill
│   │   ├── TableCard.jsx / .css           # Table card with selection and status controls
│   │   ├── ReservationCard.jsx / .css     # Customer booking card (with restaurant & pre-order details)
│   │   ├── AdminReservationRow.jsx / .css # Admin reservation row with lifecycle actions
│   │   └── FloorPlan.jsx / .css           # Interactive 2D dining hall floor plan with chairs & zone pills
│   ├── pages/
│   │   ├── LandingPage.jsx / .css         # Hero district/GPS search, featured venues & two-phone app showcase
│   │   ├── RestaurantsPage.jsx / .css     # 23-district & locality restaurant discovery + live GPS lookup
│   │   ├── ReservationsPage.jsx / .css    # 4-step reservation flow (Search → 2D Floor Plan → Pre-Order → Details) + lookup
│   │   ├── MenuPage.jsx / .css            # Menu with category/veg filters & sticky table Cart
│   │   ├── AdminPage.jsx / .css           # Multi-restaurant KPIs + Add/Delete partner restaurants
│   │   ├── AdminTablesPage.jsx / .css     # Per-restaurant table CRUD + 2D floor plan view
│   │   └── AdminReservationsPage.jsx / .css # Multi-restaurant reservation search, filter & cleanup
│   ├── App.jsx                            # Router + AdminGuard layout
│   ├── App.css                            # App-level layout, toasts & modals
│   ├── index.css                          # Global design system (CSS custom properties)
│   └── main.jsx                           # React entry point
├── .oxlintrc.json                         # Oxlint configuration
├── index.html                             # HTML shell with SEO meta tags
├── package.json
├── vite.config.js
└── README.md
```

---

## 🏗️ Architecture

### State Management
- **React Context API + `useReducer`** (`src/context/AppContext.jsx` + `src/context/appState.js`)
- **`localStorage` + `sessionStorage`** persistence — runs 100% in the browser without requiring a separate backend server
- **OpenStreetMap integration** — live GPS locality detection (`Nominatim`) and nearby venue discovery (`Overpass API`) with automatic curated fallback

### State Shape
```js
{
  restaurants: Restaurant[],     // Curated + live discovered venues
  tables: Table[],               // Tables scoped by restaurantId
  reservations: Reservation[],   // Bookings scoped by restaurantId & tableId (with optional preOrder)
  cart: CartItem[],              // Active food cart items
  orders: TableOrder[],          // Placed table orders
  selectedRestaurantId: string,  // Currently active restaurant
  selectedLocation: string,      // 'All' | 'Near Me' | West Bengal district name
  userCoords: { lat, lng } | null,
  detectedLocality: string,
  cartTableId: string,
  cartNotes: string
}
```

### Reservation Lifecycle
```
pending → confirmed → seated → completed
       ↘
         cancelled (at any stage)
```
*(Seating a guest automatically marks their table `occupied`; completing or cancelling a `seated` booking returns an `occupied` table to `available`.)*

---

## 🎨 Design System

Built with a clean **Light Coral & Deep Navy** UI theme (`src/index.css`):

| Token | Value |
|-------|-------|
| Primary Coral | `#ef4b3f` (`--color-primary`) |
| Deep Navy | `#1d2b4f` (`--color-navy`) |
| Page Background | `#f8fafc` (`--color-bg`) |
| Card Surface | `#ffffff` (`--color-surface`) |
| Typography | `Inter` + `Playfair Display` |
| Border Radius | `6px` – `24px` |

---

## 🛣️ Routes

| Path | Page | Description |
|------|------|-------------|
| `/` | Landing | Hero district/GPS search, featured venues, and interactive two-phone showcase |
| `/restaurants` | Restaurants | All 23 West Bengal districts, locality chips, live GPS nearby search & filters |
| `/reservations` | Reservations | 2D floor plan booking, optional menu pre-order, confirmation & email lookup |
| `/menu` | Menu | Restaurant-scoped menu with sticky table Cart & 18% GST calculation |
| `/admin` | Admin Dashboard | PIN-protected KPIs & Partner Restaurant Add/Delete manager |
| `/admin/tables` | Table Manager | Per-restaurant table CRUD + 2D floor plan |
| `/admin/reservations` | Booking Manager | Multi-restaurant reservation filtering, lifecycle actions & cleanup |

---

## 🔐 Admin Access

Default PIN: **`1234`**

Navigate to `/admin` (or any `/admin/*` route) and enter the PIN to unlock management routes for the active browser session.

> **Note**: The PIN is stored in `src/data/initialData.js` under `restaurantInfo.adminPin`.

---

## 📦 Languages & Tech Stack

| Technology | Version / Role | Purpose |
|------------|----------------|---------|
| **JavaScript (ES6+ / JSX)** | Core language | Application logic, state reducer, and React components |
| **HTML5 & CSS3** | Markup & styling | Semantic layout and custom CSS design system |
| `react` / `react-dom` | `19.x` | UI framework & DOM rendering |
| `react-router-dom` | `7.x` | Client-side routing |
| `lucide-react` | `1.x` | SVG icon library |
| `vite` | `8.x` | Build tool + dev server |
| `oxlint` | `1.x` | Fast JavaScript/React linter |
| **Browser Geolocation + OpenStreetMap** | Web APIs | Live GPS coordinates, Nominatim reverse geocoding & Overpass nearby search |

---

## 🧪 Available Scripts

```bash
npm run dev      # Start development server (http://localhost:5173)
npm run build    # Build for production
npm run preview  # Preview production build
npm run lint     # Run oxlint
```

---

## 🌟 Data Persistence

Data is persisted in **browser `localStorage`** (and admin PIN unlock state in `sessionStorage`):
- `bmt_restaurants_v5` — curated & live partner restaurants
- `bmt_tables_v5` — table definitions and statuses per restaurant
- `bmt_reservations_v5` — reservation records (including attached pre-orders)
- `bmt_cart_v5` — active cart items
- `bmt_orders_v5` — placed table orders
- `bmt_selected_restaurant` / `bmt_selected_location` — active restaurant & district selection

The app ships with **seed data**: **35 curated restaurants across all 23 districts of West Bengal** (9 tables each) and 4 sample reservations.

To reset to seed data, clear `bmt_*` keys in browser `localStorage`.

---

## 📄 License

This project is licensed under the MIT License.

---

<p align="center">
  Made with ❤️ using React 19 + Vite 8
</p>

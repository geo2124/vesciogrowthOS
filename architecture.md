# Architecture & Design — Vescio Growth OS

## Approved product scope
A static, front-end-only interface with realistic mock data and stateful client-side interactions. No backend, database, authentication, or external AI integrations. The owner supplied the Vescio AI logo; it is used in the sidebar on a dark surface, with teal as the primary interface accent and a warm secondary accent for Vescio Sports.

## Design direction
### Movement
Compact enterprise software workspace: a crisp operations console with familiar product navigation, a restrained premium SaaS finish, and the Vescio logo scaled as a balanced sidebar lockup.

### Core principles
1. **Operational clarity:** surface the next decision or risk before adding decorative detail.
2. **Human control:** AI actions are legible, attributed, reviewable, and reversible in the mock UI.
3. **Two brands, one system:** Vescio AI and Vescio Sports are clearly distinguishable without splitting the product into unrelated experiences.
4. **Executive calm:** dense data is grouped into deliberate layers; whitespace and concise labels prevent dashboard fatigue.

### Color philosophy
Use provisional ink/navy, warm near-white, and cool gray as the trustworthy enterprise foundation; a crisp teal accent drawn from the supplied logo signals action and AI confidence, while amber and red are reserved for warnings. Brand accent tokens remain centralized so the provided logo can guide final colors.

### Layout paradigm
A compact, structured left rail groups the workspace selector, operating views, and management controls. The main canvas uses slightly reduced spacing and scale to reveal more executive context at once while retaining readable type, an explicit brand switcher, KPI strip, and task-oriented modules. The field portal collapses chrome into a phone-sized, touch-first flow.

### Signature elements
- Slim brand switcher with colored vertical-line indicators for Vescio AI and Vescio Sports.
- AI attribution chips with initials, role, and low-key status dots; no cartoon avatars.
- Approval and SLA states expressed as clear left-edge rails and concise human-readable labels.

### Interaction philosophy
Direct manipulation with clear feedback: navigation swaps named workspaces; brand tabs filter the same system; board/table controls change CRM presentation; approval actions update mock queue state; opening a lead reveals its 360° record; call notes preview proposed downstream updates. No control should imply a real send, AI call, or backend persistence.

### Animation
Use brief 140–220 ms opacity/translate transitions for workspace and dialog changes, subtle hover/focus transitions, and no continuous motion. Respect `prefers-reduced-motion`.

### Typography system
Use a neutral, high-legibility system sans-serif stack, with restrained size contrast and tabular numerals for KPIs. Reserve a compact uppercase label style for metadata; do not overuse all-caps. Avoid remote-font dependency.

### Brand essence
**Positioning:** the executive control room for a human-led, AI-operated growth team managing two specialized technology businesses. **Personality:** composed, exacting, accountable.

### Brand voice
Headlines are outcome-oriented, labels are factual, and CTAs name the decision. Examples: “Your growth system, in motion.” and “Two leads need a human touch today.”

### Wordmark and logo
Use the supplied Vescio AI wordmark from `public/assets/images/vescio-logo-cropped.webp` in a reusable 174×42-pixel sidebar lockup on a dark surface. Keep the mark visually proportional to navigation and use a separate compact workspace selector beneath it.

### Signature brand color
Vescio teal, sampled visually from the supplied logo (implemented as the centralized teal accent token).

## Implementation architecture
- Frontend: dependency-free HTML, CSS, and JavaScript served as static files by a small Node development server; the server returns the app shell for known view URLs and has no application APIs or data persistence.
- Visual system: plain CSS with centralized variables; no component-library overhead.
- Icons: simple inline SVG icon helper, not emoji.
- Data: local JavaScript objects for mock KPIs, leads, AI roster, approvals, campaigns, and activity histories.
- State: in-memory browser state for view selection, brand filter, CRM mode, opened lead, approval outcomes, and post-call preview.
- Routes: `/`, `/approvals`, `/team`, `/campaigns`, `/crm`, and `/field`; route manifest kept in `public/manus-routes.json`.
- Responsive behavior: executive shell with responsive navigation and a dedicated touch-first field view.
- Deployment: preview only unless the owner explicitly asks to publish. Keep all browser-facing links relative.

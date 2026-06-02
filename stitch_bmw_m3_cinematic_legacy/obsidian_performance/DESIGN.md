---
name: Obsidian Performance
colors:
  surface: '#131314'
  surface-dim: '#131314'
  surface-bright: '#3a393a'
  surface-container-lowest: '#0e0e0f'
  surface-container-low: '#1c1b1c'
  surface-container: '#201f20'
  surface-container-high: '#2a2a2b'
  surface-container-highest: '#353436'
  on-surface: '#e5e2e3'
  on-surface-variant: '#c1c7d3'
  inverse-surface: '#e5e2e3'
  inverse-on-surface: '#313031'
  outline: '#8b919c'
  outline-variant: '#414751'
  surface-tint: '#a1c9ff'
  primary: '#a1c9ff'
  on-primary: '#00325a'
  primary-container: '#0066b1'
  on-primary-container: '#d0e3ff'
  inverse-primary: '#0060a8'
  secondary: '#c6c6cb'
  on-secondary: '#2f3034'
  secondary-container: '#46464b'
  on-secondary-container: '#b5b4ba'
  tertiary: '#c6c6c8'
  on-tertiary: '#2f3132'
  tertiary-container: '#636466'
  on-tertiary-container: '#e1e1e3'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#d2e4ff'
  primary-fixed-dim: '#a1c9ff'
  on-primary-fixed: '#001c38'
  on-primary-fixed-variant: '#004880'
  secondary-fixed: '#e3e2e7'
  secondary-fixed-dim: '#c6c6cb'
  on-secondary-fixed: '#1a1b1f'
  on-secondary-fixed-variant: '#46464b'
  tertiary-fixed: '#e2e2e4'
  tertiary-fixed-dim: '#c6c6c8'
  on-tertiary-fixed: '#1a1c1d'
  on-tertiary-fixed-variant: '#454749'
  background: '#131314'
  on-background: '#e5e2e3'
  surface-variant: '#353436'
typography:
  display-xl:
    fontFamily: metropolis
    fontSize: 80px
    fontWeight: '700'
    lineHeight: 96px
    letterSpacing: -0.02em
  display-xl-mobile:
    fontFamily: metropolis
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: metropolis
    fontSize: 48px
    fontWeight: '600'
    lineHeight: 56px
    letterSpacing: 0.05em
  headline-md:
    fontFamily: metropolis
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: 0.03em
  body-lg:
    fontFamily: hankenGrotesk
    fontSize: 20px
    fontWeight: '400'
    lineHeight: 32px
  body-md:
    fontFamily: hankenGrotesk
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-sm:
    fontFamily: jetbrainsMono
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.1em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  safe-margin: 64px
  gutter: 24px
  section-gap: 160px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 32px
---

## Brand & Style

The brand personality is authoritative, engineered, and cinematic. It targets an audience that values technical precision and understated luxury. The UI should evoke the feeling of standing in a darkened showroom where the product is the sole focus of a spotlight.

The design style is a hybrid of **Minimalism** and **Glassmorphism**. It utilizes "blackspace" to create an expansive, premium atmosphere. The interface stays out of the way, using translucent layers and high-contrast typography to guide the user through a narrative-driven experience. Visual weight is reserved for high-fidelity photography and performance data.

## Colors

The palette is anchored in deep obsidian and charcoal to provide a foundation of infinite depth. 

- **Primary:** M-Performance Blue (#0066B1) is used sparingly for active states, key CTAs, and performance highlights.
- **Neutrals:** The background is a true obsidian (#000000), with surfaces layered in charcoal (#0A0A0B).
- **Accents:** Silver and chrome highlights (#E5E5E7) are used for iconography and high-level headings to mimic automotive trim.
- **Glass:** Frosted overlays use a semi-transparent white with a 40px backdrop blur to maintain legibility over cinematic backgrounds.

## Typography

The typographic system balances technical precision with editorial flair.

- **Headlines:** Metropolis provides a wide-set, architectural feel. For large display titles, use tight tracking; for section headers, increase letter spacing to 5% to emulate luxury branding.
- **Body:** Hanken Grotesk offers high readability with a contemporary edge, suitable for technical specifications and narrative copy.
- **Labels/Data:** JetBrains Mono is utilized for performance specs, technical data, and UI labels, reinforcing the "engineered" nature of the design system.

## Layout & Spacing

The layout follows a **Fluid Grid** model with extreme generous padding to create an "Apple-inspired" sense of scale. 

- **Desktop:** A 12-column grid with 64px outer margins. Content should be "breathable," often utilizing 6-8 column widths centered to maximize white/blackspace.
- **Sectioning:** Large vertical gaps (160px+) separate different narrative beats to allow the user to focus on one feature at a time.
- **Mobile:** Transition to a 4-column grid with 20px margins. Full-width bleed for image containers is preferred on mobile to maintain impact.

## Elevation & Depth

This design system avoids traditional drop shadows in favor of **Glassmorphism** and **Tonal Layers**.

- **Surfaces:** Depth is achieved by placing semi-transparent panels (15% opacity white) over blurred background imagery.
- **Outlines:** Use thin, 1px "ghost" borders (#FFFFFF at 10% opacity) to define container edges without adding visual weight.
- **Depth Hierarchy:** 
  1. Base: Deep Obsidian (#000000).
  2. Level 1: Charcoal (#0A0A0B) for subtle grouping.
  3. Level 2: Glass panels with 40px backdrop-blur for interactive elements and navigation.

## Shapes

The shape language is "Soft" but leaning toward "Sharp." To mirror the precision-machined parts of an M-series vehicle, we use small corner radii (4px to 12px) rather than overly rounded circles.

- **Standard Buttons/Inputs:** 4px radius for a technical, sharp look.
- **Cards/Images:** 8px to 12px radius to provide a slight softening of the massive viewport-filling containers.
- **Interactive States:** Subtle expansion of scale (1.02x) on hover is preferred over changing the shape.

## Components

- **Navigation:** A top-fixed glassmorphic bar. Blur effect should be strong enough to keep menu items legible over any background image. Use thin silver underlines for active states.
- **Cinematic Cards:** Viewport-filling containers with text overlays. Copy should be positioned in the "negative space" of the photograph.
- **Animated Spec Counters:** Large `display-xl` numbers for torque, horsepower, and 0-60 times. Use a mono font and animate from 0 on scroll-into-view.
- **Buttons:** 
  - *Primary:* Solid silver (#E5E5E7) with black text. 
  - *Secondary:* Ghost style with a 1px silver border and glass background.
- **Input Fields:** Bottom-border only or very subtle ghost-border containers. No solid background fills unless active.
- **Scroll Indicators:** Minimalist vertical lines or "scroll" text in `label-sm` font, positioned at the bottom center of the hero section.
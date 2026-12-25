# Character Builder 3D

A browser-based character prototype builder: create stylized **male** and **female** body prototypes,
customise body proportions, face, hair and outfit, try out poses and export a PNG — all rendered with
[Three.js](https://threejs.org/) and React.

> This README is expanded as the project is built. See [`docs/DEVELOPMENT_PLAN.md`](docs/DEVELOPMENT_PLAN.md)
> for objectives and the development key-part plan.

## Tech stack

- **React 19** + **TypeScript** + **Vite**
- **Three.js** (installed locally, used directly — no wrapper library)
- **React Router** for the Builder / About routes

## Getting started

```bash
npm install
npm run dev      # start the dev server
npm run build    # type-check and build for production
npm run lint     # lint the project
npm run preview  # preview the production build
```

## Project structure (target)

```
src/
  components/   reusable React components (UI primitives, layout, builder, viewport)
  data/         catalogs, defaults, presets
  pages/        route pages (Builder, About, Not Found)
  styles/       all CSS: tokens, base, components, layout, pages
  three/        all Three.js use cases (engine, stage, lights, character, hair, outfit, poses)
  types/        shared domain types
  utils/        reusable framework-agnostic utilities
docs/           development plan
```

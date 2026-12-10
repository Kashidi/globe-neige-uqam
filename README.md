# Boule à neige UQAM ❄️

Projet pour le défi **Festive.js** de l'AGEEI : une boule à neige interactive avec le campus des sciences de l'UQAM en voxels et le métro qui circule dans le socle.

🔗 **Démo en ligne :** [_(Hosted on Netlify)_](https://thunderous-moonbeam-28e3a4.netlify.app/)

## Fonctionnalités

- Saisir et secouer le globe pour faire tomber la neige
- Passer du jour à la nuit (fenêtres, sapin et plaque qui s'illuminent)
- Cliquer sur la station pour appeler le métro (compte à rebours, signal et carillon)
- Vitre embuée à essuyer et givre sur les bords

## Technologies

- **JavaScript**
- **Three.js** : rendu 3D, matériaux, lumières, effet de lueur (bloom)
- **Vite** : serveur de développement et build
- **MagicaVoxel** : modélisation du campus, de la station et du métro
- **Canvas 2D** : écran de la station, plaque, buée et givre
- **Audio HTML5 / Web Audio** : sons du métro

## Lancer le projet

```bash
npm install
npm run dev
```

## Utilisation de l'IA

**Claude (Anthropic)** a servi d'assistant pour la planification, l'explication de Three.js, l'écriture d'une partie du code (neige, métro, éclairage jour/nuit, effets d'écran) et le débogage. La conception, la modélisation voxel et l'assemblage final ont été faits par moi.

## Crédits

- Sons et images externes :[ _(Audio de la STM)_](https://www.youtube.com/watch?v=RqjujiiDTDk) [ _(Audio de la cloche)_](https://www.youtube.com/watch?v=Hj_htMCozf8)

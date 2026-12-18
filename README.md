# Deuda de Argentina con el FMI

[Abrir la web](https://maxicris.github.io/deuda-fmi-argentina/)

Visualización interactiva hecha con Three.js y Vite. El monto central suma al capital pendiente una estimación de los intereses y recargos desde que se registró el saldo. El contador inferior muestra cuánto corresponde al tiempo de tu visita.

![Interfaz con la deuda estimada, los billetes en 3D y el contador de intereses de la visita](./docs/Vista.png)

Mantené presionado un billete y arrastralo para quemarlo. El efecto es visual y no cambia las cifras.

## Cómo probarlo

Con Node.js 22.12 o superior y un navegador con WebGL 2, ejecutá estos comandos en la carpeta del proyecto.

```sh
npm ci
npm run dev
```

Abrí la dirección que muestra Vite. Para generar una versión local que puedas abrir sin servidor, ejecutá `npm run build` y abrí `Deuda.html`.

## Organización

- `src/` contiene la interfaz, el contador y la escena 3D.
- `src/assets/` guarda las imágenes de los billetes y del contador.
- `data/` conserva la última lectura del FMI.
- `scripts/` contiene el actualizador y el generador del HTML autónomo.
- `docs/` incluye la captura de la interfaz.

## Publicación

GitHub Actions compila y publica `dist/` en GitHub Pages cuando se suben cambios a `main`. También se puede iniciar la publicación manualmente desde Actions. La web usa los datos guardados en el repositorio. Para renovarlos, ejecutá `npm run update` y subí el cambio de `data/data.json`.

## De dónde salen los datos

El servidor de desarrollo consulta el [saldo del FMI](https://www.imf.org/external/np/fin/tad/balmov2.aspx?type=TOTAL) y la [cotización del DEG en dólares](https://www.imf.org/external/np/fin/data/rms_sdrv.aspx) al iniciar y cada 24 horas. Si la consulta falla, conserva la última lectura en `data/data.json`. También podés actualizarla con `npm run update`.

**El aumento por segundo es una estimación.** Se distribuyen los [cargos proyectados por el FMI](https://www.imf.org/external/np/fin/tad/extforth.aspx?category=forth&date1key=2026-11-30&extend=y&memberkey1=30&overforth=f&schedule=exp&trxtype=repchg&year=2026) entre los 92 días de noviembre de 2026 a enero de 2027. Al cambiar de trimestre hay que revisar los importes y el período en `src/main.js` e `index.html`. La sección «Fuentes y cálculo» explica las cuentas.

Las imágenes del billete provienen del [U.S. Currency Education Program](https://www.uscurrency.gov/denominations/100).

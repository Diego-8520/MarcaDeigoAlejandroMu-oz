# Hero que nace: destello + nacimiento

**Pedido:** animaciones grandes al entrar, que la página "nazca" cada vez que se abre, impacte y retenga la atención.

## Enfoques considerados

- **A. Telón de marca** (pantalla negra, logo, cortina lima): máximo impacto, pero hace esperar ~1,8 s, cansa al repetirse y castiga el LCP.
- **B. Nacimiento sin telón**: el hero se arma (letras, cursor, onda de puntos) sin tapar nada. Menos golpe.
- **C. Destello + nacimiento (elegido)**: barrido lima de ~0,6 s (`IntroFlash` del video-kit) y detrás el nacimiento de B. Golpe de entrada sin espera larga.

## Secuencia (carga completa de la página)

1. **Destello** (0–0,62 s): panel lima a pantalla completa que entra por la izquierda y sale por la derecha. Solo en carga dura (clase `boot` del script de arranque, se quita a los 3 s).
2. **Nombre letra a letra** (desde 0,3 s): cada carácter de "Diego Alejandro Muñoz" sube desde su máscara (`SplitChars`), escalonado 38 ms, mientras el titular se ensancha de wdth 100 a 125 (`WidthBreath`).
3. **Cursor que aterriza**: el cuadro lima cae sobre el punto final con un rebote (squash) y luego parpadea 4 veces.
4. **Onda de puntos**: al aterrizar el cursor, el campo de puntos nace en una onda que sale desde el cursor (`DotRipple`).
5. **Línea que se dibuja** bajo el nombre, luego frase serif, entradilla + CTA y la franja de palabras clave desde abajo.

Navegación interna de vuelta a la home: sin destello y sin el retraso inicial.

## Restricciones

- Sin JS o con `prefers-reduced-motion`: página estática y completa.
- Táctil: misma secuencia; la onda corre una vez y el canvas se detiene.
- Sin desplazamiento de layout (el ensanche no cambia la altura; líneas con `nowrap`).
- Medir el LCP antes/después; el nombre arranca oculto bajo su máscara.

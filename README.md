# Simulador de Examen de Admision

Aplicacion web para simular un examen de admision universitario enfocado en matematicas, razonamiento logico y problemas aplicados a Administracion de Empresas Gastronomicas.

## Caracteristicas

- Pantalla de inicio con nombre del estudiante.
- Modo examen cronometrado de 60 minutos.
- Modo practica sin limite de tiempo.
- Banco generado de 100 preguntas divididas en 12 categorias.
- Seleccion aleatoria de 30 preguntas por intento.
- Navegacion hacia preguntas anteriores y siguientes.
- Boton por pregunta para ver la respuesta correcta y el procedimiento.
- Calificacion automatica sobre 100 puntos.
- Revision de respuestas correctas e incorrectas con explicacion.
- Estadisticas por categoria con Chart.js.
- Historial de intentos y ranking personal en `localStorage`.
- Diseno responsive para computadora y celular.

## Ejecucion local

Puedes abrir `index.html` directamente en el navegador.

Tambien puedes servirlo con Python:

```bash
python -m http.server 8000
```

Luego entra a:

```text
http://localhost:8000
```

## Despliegue en Coolify

El proyecto incluye un `Dockerfile` con nginx. En Coolify selecciona despliegue por Dockerfile y expone el puerto `80`.

## Archivos principales

- `index.html`: estructura de pantallas.
- `styles.css`: diseno visual y responsive.
- `script.js`: banco de preguntas, examen, calificacion, estadisticas, historial y ranking.

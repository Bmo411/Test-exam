# Simulador de Examen de Admision

Aplicacion web para simular un examen de admision universitario enfocado en matematicas, razonamiento logico y problemas aplicados a Administracion de Empresas Gastronomicas.

## Caracteristicas

- Pantalla de inicio con nombre del estudiante.
- Perfil original para Administracion de Empresas Gastronomicas.
- Perfil V2 para Ingenieria UP sin calculo, con mayor dificultad.
- Modo examen cronometrado de 60 minutos.
- Modo V2 cronometrado de 90 minutos.
- Modo practica sin limite de tiempo.
- Banco gastronomico de 100 preguntas y banco de ingenieria de 120 preguntas.
- Seleccion aleatoria de 30 preguntas en el perfil gastronomico y 40 en Ingenieria UP V2.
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

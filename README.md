# Gestor de notas

Pequeña app web estática para crear, editar y borrar notas. Cada nota puede tener un color y una hora asignada. Los datos se guardan en el navegador (localStorage).

Cómo usar

- Abre `index.html` en un navegador moderno.
- Rellena título, contenido, elige color y hora; pulsa "Guardar nota".
- Las notas aparecen abajo como tarjetas con el borde izquierdo coloreado.
- Puedes editar o borrar notas.

Nuevas funcionalidades añadidas:

- Búsqueda y filtros: usa el campo de búsqueda para buscar por título o contenido; filtra por color o por hora.
- Exportar/Importar: puedes exportar todas las notas a un archivo `notas.json` y volver a importarlas (vía el botón "Importar").
- Recordatorios: si asignas una hora a una nota, la aplicación intentará avisarte (resaltando la tarjeta y usando Notificaciones del navegador si das permiso). Si la hora ya pasó en el día, el recordatorio se programará para el siguiente día a esa hora.

Limitaciones

- No hay sincronización en servidor; los datos quedan en tu navegador.
- Validación mínima.

Posibles mejoras

- Filtrado/búsqueda por color/hora.
- Exportar/importar JSON.
- Añadir recordatorios con notificaciones.

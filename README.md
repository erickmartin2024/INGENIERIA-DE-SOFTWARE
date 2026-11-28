# RecuperaULima — Sprint 1

Sistema web de gestión de objetos perdidos y encontrados en el campus de la **Universidad de Lima** (Curso de Ingeniería de Software).

## Alcance del incremento (Sprint 1)

Este repositorio contiene el incremento funcional correspondiente al **Sprint 1 (Release 01)**, cubriendo las siguientes historias de usuario:

- **HU-01 · Iniciar sesión con correo institucional**: Autenticación con validación de dominio institucional (`@ulima.edu.pe` y `@aloe.ulima.edu.pe`), verificación local de contraseña mediante `PBKDF2` (`SHA-256`) y cierre de sesión seguro.
- **HU-02 · Acceder según el rol asignado**: Navegación diferenciada según el rol del usuario (`Usuario general`, `Personal autorizado` y `Personal administrativo`) y protección de la ruta `#panel` con respuesta `403 Acceso denegado` para cuentas sin permisos administrativos.
- **HU-03 · Registrar un objeto perdido**: Formulario con validación de campos obligatorios (categoría, fecha aproximada, lugar del campus y descripción), creación de reporte en estado `Perdido` con asiento inicial de historial y consulta posterior en *Mis reportes*.
- **HU-04 · Adjuntar una fotografía al reporte de pérdida**: Carga opcional de imagen (clic o arrastrar y soltar) con validación de firma binaria (`JPG` o `PNG`), límite máximo de `5 MB`, vista previa y visualización en el detalle del reporte.

## Ejecución local

1. Clona este repositorio o descarga los archivos.
2. Abre `index.html` directamente en un navegador moderno (Chrome o Edge) con almacenamiento local (`localStorage`) habilitado, o sírvelo mediante cualquier servidor estático local.

## Cuentas de demostración

Contraseña común de prueba para todas las cuentas: `Recupera01!`

| Rol | Usuario | Correo institucional |
| :--- | :--- | :--- |
| Usuario general | Ana Torres | `ana.torres@aloe.ulima.edu.pe` |
| Personal administrativo | Luis Rojas | `luis.rojas@ulima.edu.pe` |
| Personal autorizado | Custodia | `custodia@ulima.edu.pe` |

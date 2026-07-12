# Seguridad en UDLAFood

Este documento describe las medidas de seguridad aplicadas en UDLAFood, especialmente en la gestión de usuarios, contraseñas, login, pagos simulados y manejo de datos sensibles.

## Objetivo de seguridad

El objetivo principal es evitar que las credenciales y datos sensibles queden expuestos directamente en el código fuente, en GitHub o en las respuestas de las APIs.

UDLAFood implementa seguridad básica académica, suficiente para demostrar buenas prácticas iniciales dentro de una arquitectura de microservicios.

## Seguridad en usuarios

El sistema cuenta con un `Users Service`, ubicado en:

```txt
backend/src/services/users-service.js
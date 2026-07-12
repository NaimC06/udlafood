# UDLAFood

UDLAFood es un sistema web académico para la gestión de pedidos de postres en un entorno universitario. El proyecto aplica principios de Arquitectura de Software mediante microservicios, API Gateway, mensajería con RabbitMQ, Docker, base de datos PostgreSQL, frontend en React, pagos simulados, sistema de recompensas, integración con IA y una función serverless con Azure Functions.

## Objetivo del proyecto

Diseñar e implementar una plataforma modular, mantenible y escalable que permita a estudiantes y administradores gestionar pedidos dentro de una cafetería universitaria.

El sistema permite:

- Iniciar sesión como cliente o administrador.
- Visualizar productos disponibles.
- Crear pedidos de postres.
- Validar y descontar stock automáticamente.
- Simular pagos con tarjeta o efectivo.
- Usar una ruleta diaria de recompensas.
- Generar y aplicar cupones.
- Enviar notificaciones mediante eventos.
- Consultar resúmenes administrativos con IA.
- Integrar una Azure Function como componente serverless.

## Arquitectura general

El sistema está construido bajo una arquitectura basada en microservicios. El frontend no se comunica directamente con cada servicio, sino que todas las peticiones pasan por un API Gateway.

```txt
Frontend React
      |
      v
API Gateway
      |
      |---------------- Users Service
      |---------------- Products Service
      |---------------- Orders Service
      |---------------- Payments Service
      |---------------- Rewards Service
      |---------------- Notifications Service
      |---------------- Azure Function
      |
      v
RabbitMQ + Worker
      |
      v
PostgreSQL / Servicios de datos
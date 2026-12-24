---
id: 9
lang: es
title: "KCNA o CKA: qué certificación de Kubernetes hacer primero"
slug: kcna-o-cka-que-certificacion-kubernetes-hacer-primero
description: "KCNA es un test de 90 minutos; CKA son dos horas resolviendo tareas en un clúster real. Compáralas y decide si necesitas pasar por la primera."
certificazione: kcna-kubernetes-cloud-native
parola_chiave: kcna
stato: BOZZA NON PUBBLICATA
verificato_il: 2026-12-24
---

# KCNA o CKA: qué certificación de Kubernetes hacer primero

**KCNA** comprueba si entiendes Kubernetes. **CKA** comprueba si sabes administrarlo. La primera es un examen tipo test; la segunda, dos horas de tareas en una terminal, con clústeres reales.

No hace falta tener KCNA para presentarse a CKA. Si ya trabajas con contenedores y usas `kubectl` con soltura, puedes ir directamente a CKA. Si Kubernetes todavía te suena a nombre raro, empieza por KCNA.

## Comparación

| | KCNA | CKA |
|---|---|---|
| Nombre | Kubernetes and Cloud Native Associate | Certified Kubernetes Administrator |
| Formato | Tipo test, en línea y vigilado | Tareas prácticas en línea de comandos |
| Duración | 90 minutos | 2 horas |
| Preguntas | 60 | Varía |
| Para aprobar | 75 % | 66 % |
| Validez | 2 años | 2 años |
| Segundo intento incluido | Sí | Sí |
| Precio en diciembre de 2026 | 250 USD | 445 USD |

El dato curioso es la nota: KCNA pide más porcentaje. No significa que sea más difícil, sino que es otro tipo de prueba.

## Qué entra en KCNA

| Dominio | Peso |
|---|---|
| Fundamentos de Kubernetes | 44 % |
| Orquestación de contenedores | 28 % |
| Entrega de aplicaciones cloud native | 16 % |
| Arquitectura cloud native | 12 % |

Casi la mitad del examen son fundamentos: pods, deployments, services, namespaces y las piezas del plano de control. Si tienes poco tiempo, empieza por ahí.

## Cuándo merece la pena KCNA

- Vienes de otro campo y quieres un objetivo cercano.
- Eres responsable de producto, preventa o gestión y necesitas entender a tu equipo técnico.
- Vas a hacer CKA, pero prefieres dividir el esfuerzo en dos etapas.

Hay una ventaja añadida: si alguna vez obtuviste KCNA, aprobar CKA o CKAD la pone al día, aunque haya caducado. Eso sí, aprobar CKA sin haber tenido KCNA no te da KCNA.

## Cuándo ir directo a CKA

- Administras Linux o contenedores en tu trabajo.
- La oferta que te interesa pide CKA por su nombre.
- Puedes practicar en un clúster varias horas por semana.

CKA es un examen práctico: leer no basta para prepararlo. El examen mide lo rápido que resuelves, no lo que recuerdas.

## ¿Estás listo? Prueba esto

Crea un clúster local con minikube o kind y haz lo siguiente sin consultar una guía paso a paso:

1. Crea un deployment con tres réplicas de nginx: `kubectl create deployment web --image=nginx --replicas=3`.
2. Expónlo dentro del clúster: `kubectl expose deployment web --port=80`.
3. Cambia la imagen a una etiqueta que no existe y observa qué ocurre.
4. Encuentra la causa con `kubectl describe pod` y `kubectl get events`.
5. Vuelve a la versión anterior: `kubectl rollout undo deployment/web`.

Si lo has resuelto en diez minutos, CKA es un objetivo razonable. Si te has perdido en el segundo paso, KCNA te dará la base que falta.

## Tres preguntas al estilo KCNA

**¿Qué componente guarda el estado del clúster?**
etcd. El API server es la puerta de entrada, pero los datos se guardan en etcd.

**Un pod desaparece y otro ocupa su lugar automáticamente. ¿Quién mantiene el número de réplicas?**
El ReplicaSet, que normalmente gestiona un Deployment.

**¿Por qué conviene usar un Service en lugar de la IP de un pod?**
Porque la IP del pod cambia cuando se vuelve a crear. El Service ofrece una dirección estable.

## Cómo practicar en CertifyQuiz

La [página de KCNA](/es/certificaciones/kcna-kubernetes-cloud-native) tiene más de 200 preguntas en español y una simulación con tiempo, de opción múltiple como el examen KCNA. También puedes calentar con estas [preguntas de práctica de KCNA](/es/blog/kcna-preguntas-de-practica-kubernetes-2026).

CertifyQuiz no prepara la parte práctica de CKA: para eso necesitas un clúster y muchas horas de terminal. La [ruta cloud](/es/roadmap-cloud) te ayuda a situar Kubernetes entre las demás certificaciones.

## Preguntas frecuentes

**¿Hay que saber programar para KCNA?**
No. Ayuda entender YAML y la línea de comandos.

**¿El examen KCNA está en español?**
Consulta los idiomas en la página de la Linux Foundation antes de comprarlo. Aunque estudies en español, conviene conocer los términos en inglés.

**¿Cuánto tiempo necesito?**
Con base técnica, entre tres y seis semanas para KCNA. Para CKA, cuenta varios meses de práctica si partes de cero.

## Fuentes

- [CertDirectory: formato y dominios de KCNA](https://certdirectory.io/blog/kcna-exam-guide-domains-format-and-a-four-week-plan)
- [Gnoseed: KCNA y CKA comparadas](https://gnoseed.com/guides/kcna-vs-cka)
- [Linux Foundation: certificaciones](https://training.linuxfoundation.org/certification-catalog/)
- [Linux Foundation: programa de renovación CARE](https://training.linuxfoundation.org/care-program/)

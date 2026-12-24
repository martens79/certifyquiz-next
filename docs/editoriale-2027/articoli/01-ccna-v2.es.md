---
id: 1
lang: es
title: "¿CCNA v1.1 o v2.0? Qué examen elegir antes del 3 de febrero de 2027"
slug: ccna-v1-1-o-v2-0-que-examen-elegir
description: "El 2 de febrero de 2027 es el último día del CCNA v1.1. Compara los dominios, mira qué temas entran y salen, y decide cuándo reservar tu examen."
certificazione: ccna
parola_chiave: examen ccna v2.0
stato: BOZZA NON PUBBLICATA
verificato_il: 2026-12-24
---

# ¿CCNA v1.1 o v2.0? Qué examen elegir antes del 3 de febrero de 2027

El último día para presentarse al CCNA v1.1 es el **2 de febrero de 2027**. Desde el día siguiente solo existe la versión 2.0. El código sigue siendo 200-301, el examen dura lo mismo, 120 minutos, y las dos versiones no conviven.

La certificación que consigues es la misma. Por eso no importa cuál "vale más", sino cuál puedes aprobar con lo que ya has estudiado.

## Una regla para decidir

- **Ya has visto casi todo el temario y tus simulacros son estables:** reserva la v1.1 y deja unos días de margen.
- **Vas por la mitad:** mira el calendario. Si no te da tiempo a terminar y hacer dos simulacros completos antes de que acabe enero, pásate a la v2.0.
- **Todavía no has empezado:** estudia directamente la v2.0.

Cuidado con el margen. Si suspendes la v1.1 en los últimos días, el segundo intento será con la v2.0, es decir, con otro temario.

## Los dominios, lado a lado

| CCNA v1.1 | Peso | CCNA v2.0 | Peso |
|---|---|---|---|
| Network Fundamentals | 20 % | Network Infrastructure and Connectivity | 25 % |
| Network Access | 20 % | Switching and Network Access | 25 % |
| IP Connectivity | 25 % | IP Routing | 20 % |
| IP Services | 10 % | Network Services and Security | 20 % |
| Security Fundamentals | 15 % | (integrado en el dominio anterior) | |
| Automation and Programmability | 10 % | AI, Network Operations and Management | 10 % |

Los dominios pasan de seis a cinco, pero el cambio importante está en los verbos. Muchos temas de la v2.0 piden **resolver una avería**, mientras que la v1.1 pedía describir o configurar.

## Qué temas entran

- **OSPFv3 para IPv6**, en una sola área, junto a OSPFv2.
- **VRRP** además de HSRP: hay que interpretar el estado de los dos.
- **Registros DNS**: A, AAAA, CNAME, MX, NS y PTR, a partir de un síntoma.
- **Más protección de capa 2**: storm control y RA guard.
- **Copias seguras** de archivos y configuraciones con SFTP y SCP.
- **IA en la operación de redes**: qué hacen los agentes y cómo elegir un buen prompt.

## Qué temas ya no aparecen

De la lista oficial han salido, entre otros, la comparación entre TCP y UDP, las arquitecturas de topología, QoS, NTP, las API REST y JSON, y Terraform.

Que no aparezcan no los hace inútiles. Sin entender TCP no puedes leer una captura de paquetes, y la v2.0 te pide usarla para diagnosticar.

## Si ya estudiaste la v1.1, ¿cuánto te falta?

Menos de lo que parece. Subnetting, VLAN, troncales, EtherChannel, Rapid PVST+, rutas estáticas, OSPF, NAT, ACL y DHCP siguen en el centro. Este orden funciona bien:

1. **OSPFv3**: repite en IPv6 los laboratorios de OSPF que ya dominas. Cambia la configuración, no la lógica de las adyacencias.
2. **Diagnóstico**: parte de un laboratorio que funcione, pide a alguien que rompa algo y encuéntralo con `show`, `ping` y `traceroute`.
3. **VRRP y protección de capa 2**: unas horas para cada tema si ya entiendes HSRP y port security.
4. **DNS**: practica a identificar el registro incorrecto con síntomas como "la web abre, pero el correo no llega".
5. **IA y gestión**: déjalo para el final. Pesa un 10 %.

## Tres preguntas para saber cómo vas

**1. Un router aprende una ruta por defecto por OSPF y además tiene `ip route 0.0.0.0 0.0.0.0 203.0.113.2 200`. ¿Cuándo entra la ruta estática en la tabla?**
Solo cuando desaparece la de OSPF. Su distancia administrativa, 200, es peor que 110, la de OSPF. Es una ruta estática flotante.

**2. Un PC envía Router Advertisements por un puerto de acceso. ¿Qué función los bloquea?**
RA guard. DHCP snooping filtra mensajes DHCP, no los anuncios de routers IPv6.

**3. Dos switches tienen la misma prioridad en una VLAN. ¿Cuál será el root bridge?**
El que tenga la dirección MAC más baja. Si quieres elegirlo tú, configura la prioridad.

Si has fallado la primera, repasa cómo elige rutas un router: cuenta en las dos versiones.

## Cómo practicar en CertifyQuiz

Hoy el [banco de preguntas CCNA de CertifyQuiz](/es/certificaciones/ccna) sigue la **v1.1**. Encaja con quien se examina antes del 2 de febrero y sirve para la parte común a las dos versiones. Todavía no cubre las novedades de la lista anterior; para esos temas, parte del programa oficial.

Para repasar direccionamiento tienes la [guía de subnetting](/es/blog/subnetting-ccna), y para hacerte una idea del nivel, las [preguntas de práctica CCNA](/es/blog/preguntas-ccna-200-301-2026-test-de-practica). La [ruta de redes](/es/roadmap-networking) te enseña qué viene antes y después.

## Preguntas frecuentes

**¿Pierde valor en febrero el CCNA obtenido con la v1.1?**
No. Es la misma certificación y vale hasta su fecha de caducidad normal.

**¿El examen está en español?**
Consulta los idiomas disponibles al reservar: Cisco puede publicarlos en fechas distintas para cada versión.

**¿Me sirve un libro de la v1.1 para la v2.0?**
Sí para los temas comunes. Compara el índice con el programa de la v2.0 y completa lo que falte.

## Fuentes

- [Cisco: temas del examen CCNA v2.0 (PDF)](https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf)
- [Cisco Learning Network](https://learningnetwork.cisco.com/)
- [CisNet: comparación entre v1.1 y v2.0](https://www.cisnet.ca/blog/ccna-v2-0-vs-v1-1)

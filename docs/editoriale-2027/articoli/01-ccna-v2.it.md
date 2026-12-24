---
id: 1
lang: it
title: "CCNA v1.1 o v2.0? Quale esame scegliere prima del 3 febbraio 2027"
slug: ccna-v2-0-o-v1-1-quale-esame-scegliere
description: "Il 2 febbraio 2027 è l'ultimo giorno per la CCNA v1.1. Domini a confronto, argomenti nuovi ed eliminati, e una regola semplice per decidere quando prenotare."
certificazione: ccna
parola_chiave: ccna v2.0
stato: BOZZA NON PUBBLICATA
verificato_il: 2026-12-24
---

# CCNA v1.1 o v2.0? Quale esame scegliere prima del 3 febbraio 2027

L'ultimo giorno per sostenere la CCNA v1.1 è il **2 febbraio 2027**. Dal giorno dopo si sostiene solo la v2.0. Il codice resta 200-301, la durata resta 120 minuti e non c'è un periodo in cui convivono.

La certificazione che ottieni è la stessa. Quindi la domanda non è quale valga di più, ma quale puoi superare con quello che hai già studiato.

## La regola per decidere

- **Hai già coperto quasi tutto il programma e nelle simulazioni sei stabile:** prenota la v1.1, lasciando qualche giorno di margine.
- **Sei a metà:** guarda la data. Se non riesci a finire e a fare almeno due simulazioni complete prima di fine gennaio, passa alla v2.0.
- **Devi ancora iniziare:** studia direttamente la v2.0.

Attenzione al margine. Se non superi la v1.1 negli ultimi giorni, il secondo tentativo sarà sulla v2.0, cioè su un programma diverso.

## I domini a confronto

| CCNA v1.1 | Peso | CCNA v2.0 | Peso |
|---|---|---|---|
| Network Fundamentals | 20% | Network Infrastructure and Connectivity | 25% |
| Network Access | 20% | Switching and Network Access | 25% |
| IP Connectivity | 25% | IP Routing | 20% |
| IP Services | 10% | Network Services and Security | 20% |
| Security Fundamentals | 15% | (confluita nel dominio precedente) | |
| Automation and Programmability | 10% | AI, Network Operations and Management | 10% |

I domini scendono da sei a cinque, ma il cambiamento più importante è nei verbi. Molti obiettivi della v2.0 chiedono di **risolvere un problema**, dove la v1.1 chiedeva di descrivere o configurare.

## Che cosa entra

- **OSPFv3 per IPv6**, a singola area, accanto a OSPFv2.
- **VRRP** insieme a HSRP: serve leggere lo stato operativo di entrambi.
- **Record DNS**: A, AAAA, CNAME, MX, NS e PTR, partendo dal sintomo.
- **Protezioni di livello 2** in più: storm control e RA guard.
- **Copie sicure** di file e configurazioni con SFTP e SCP.
- **AI nelle operazioni di rete**: ruolo degli agenti e scelta di un prompt adeguato.

## Che cosa non compare più

Dall'elenco ufficiale sono spariti, tra gli altri, il confronto TCP/UDP, le architetture di topologia, QoS, NTP, le API REST e JSON, Terraform.

"Non compare" non vuol dire "inutile". Senza sapere come funziona TCP non leggi una cattura di pacchetti, e la v2.0 ti chiede proprio di usarne una per diagnosticare.

## Se hai già studiato la v1.1, quanto devi rifare?

Meno di quanto temi. Subnetting, VLAN, trunk, EtherChannel, Rapid PVST+, routing statico, OSPF, NAT, ACL e DHCP restano al centro. Un ordine di lavoro sensato è questo:

1. **OSPFv3**: rifai in IPv6 i laboratori OSPF che conosci già. Cambia la configurazione, non la logica delle adiacenze.
2. **Diagnosi**: prendi un laboratorio funzionante, fai rompere qualcosa a un'altra persona e trovalo con `show`, `ping` e `traceroute`.
3. **VRRP e protezioni L2**: poche ore ciascuno se HSRP e port security ti sono chiari.
4. **DNS**: esercitati a dire quale record è sbagliato partendo da "il sito si apre, la posta non arriva".
5. **AI e gestione**: lascialo per ultimo. Pesa il 10%.

## Tre domande per capire dove sei

**1. Un router ha una rotta predefinita via OSPF e questa rotta statica: `ip route 0.0.0.0 0.0.0.0 203.0.113.2 200`. Quando entra nella tabella di routing?**
Solo se la rotta OSPF sparisce. La distanza amministrativa 200 è peggiore di 110, quella di OSPF: è una rotta statica *floating*.

**2. Su una porta di accesso arrivano Router Advertisement da un PC. Quale funzione li blocca?**
RA guard. DHCP snooping filtra i messaggi DHCP, non gli annunci dei router IPv6.

**3. Due switch hanno lo stesso valore di priorità per una VLAN. Chi diventa root bridge?**
Quello con il MAC address più basso. Se vuoi scegliere tu, imposta la priorità.

Se hai sbagliato la prima, il punto da ripassare è la scelta della rotta, che pesa in entrambe le versioni.

## Come allenarti su CertifyQuiz

Oggi la banca domande [CCNA di CertifyQuiz](/it/certificazioni/ccna) segue la **v1.1**. È adatta a chi sostiene l'esame entro il 2 febbraio e resta utile per la parte comune alle due versioni. Non copre ancora le novità elencate sopra: per quelle parti dal programma ufficiale.

Se non sai da dove cominciare, il [percorso di studio CCNA](/it/study-path/ccna) parte da un test e ti indica gli argomenti deboli. Per l'indirizzamento IP c'è la [guida al subnetting](/it/blog/subnetting-ccna-spiegato-semplice-guida-pratica-2026-or-certifyquiz).

## Domande frequenti

**La CCNA presa con la v1.1 perde valore a febbraio?**
No. Il titolo è lo stesso e vale fino alla sua scadenza naturale.

**Il prezzo cambia con la versione?**
Controllalo al momento della prenotazione: varia anche per Paese.

**Posso usare un libro della v1.1 per la v2.0?**
Sì per la parte comune, a patto di confrontare l'indice con il programma v2.0 e colmare le parti mancanti.

## Fonti

- [Cisco: argomenti d'esame CCNA v2.0 (PDF)](https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf)
- [Cisco Learning Network](https://learningnetwork.cisco.com/)
- [CisNet: confronto tra v1.1 e v2.0](https://www.cisnet.ca/blog/ccna-v2-0-vs-v1-1)

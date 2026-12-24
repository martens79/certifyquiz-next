---
id: 1
lang: fr
title: "CCNA v1.1 ou v2.0 ? Quel examen passer avant le 3 février 2027"
slug: ccna-v1-1-ou-v2-0-quel-examen-passer
description: "Le 2 février 2027 est le dernier jour du CCNA v1.1. Domaines comparés, sujets ajoutés et retirés, et une règle simple pour choisir votre date d'examen."
certificazione: ccna
parola_chiave: ccna v2.0
stato: BOZZA NON PUBBLICATA
verificato_il: 2026-12-24
---

# CCNA v1.1 ou v2.0 ? Quel examen passer avant le 3 février 2027

Le dernier jour pour passer le CCNA v1.1 est le **2 février 2027**. Dès le lendemain, seule la version 2.0 est proposée. Le code reste 200-301, la durée reste de 120 minutes et les deux versions ne coexistent pas.

La certification obtenue est la même. Inutile donc de chercher laquelle « vaut » le plus : demandez-vous plutôt laquelle vous pouvez réussir avec ce que vous avez déjà étudié.

## Une règle simple

- **Vous avez vu presque tout le programme et vos examens blancs sont stables :** réservez la v1.1, avec quelques jours de marge.
- **Vous en êtes à la moitié :** regardez le calendrier. Si vous ne pouvez pas terminer et faire deux examens blancs complets avant la fin janvier, passez à la v2.0.
- **Vous n'avez pas commencé :** étudiez directement la v2.0.

Gardez une vraie marge. En cas d'échec à la v1.1 dans les derniers jours, la deuxième tentative portera sur la v2.0, donc sur un autre programme.

## Les domaines côte à côte

| CCNA v1.1 | Poids | CCNA v2.0 | Poids |
|---|---|---|---|
| Network Fundamentals | 20 % | Network Infrastructure and Connectivity | 25 % |
| Network Access | 20 % | Switching and Network Access | 25 % |
| IP Connectivity | 25 % | IP Routing | 20 % |
| IP Services | 10 % | Network Services and Security | 20 % |
| Security Fundamentals | 15 % | (intégré au domaine précédent) | |
| Automation and Programmability | 10 % | AI, Network Operations and Management | 10 % |

On passe de six à cinq domaines, mais le changement important se trouve dans les verbes. Beaucoup d'objectifs de la v2.0 demandent de **dépanner**, là où la v1.1 demandait de décrire ou de configurer.

## Ce qui arrive

- **OSPFv3 pour IPv6**, en zone unique, à côté d'OSPFv2.
- **VRRP** en plus de HSRP : il faut savoir lire l'état des deux.
- **Les enregistrements DNS** : A, AAAA, CNAME, MX, NS et PTR, à partir d'un symptôme.
- **Davantage de protection en couche 2** : storm control et RA guard.
- **Les copies sécurisées** de fichiers et de configurations avec SFTP et SCP.
- **L'IA dans l'exploitation réseau** : rôle des agents et choix d'un prompt adapté.

## Ce qui n'est plus cité

La liste officielle ne mentionne plus, entre autres, la comparaison TCP/UDP, les architectures de topologie, la QoS, NTP, les API REST et JSON, ni Terraform.

Cela ne rend pas ces notions inutiles. Sans comprendre TCP, on ne lit pas une capture de paquets, et la v2.0 vous demande justement de diagnostiquer avec une capture.

## Vous avez déjà étudié la v1.1 : que reste-t-il à faire ?

Moins que vous ne le craignez. Le subnetting, les VLAN, les trunks, EtherChannel, Rapid PVST+, le routage statique, OSPF, le NAT, les ACL et le DHCP restent au cœur du programme. Un ordre de travail efficace :

1. **OSPFv3** : refaites en IPv6 les labs OSPF que vous maîtrisez. La configuration change, pas la logique des adjacences.
2. **Dépannage** : partez d'un lab qui fonctionne, faites-y introduire une panne, puis trouvez-la avec `show`, `ping` et `traceroute`.
3. **VRRP et protections de couche 2** : quelques heures chacun si HSRP et port security sont clairs pour vous.
4. **DNS** : entraînez-vous à nommer l'enregistrement fautif à partir d'un symptôme, par exemple « le site s'ouvre, mais les e-mails n'arrivent pas ».
5. **IA et gestion** : gardez ce domaine pour la fin. Il pèse 10 %.

## Trois questions pour vous situer

**1. Un routeur apprend une route par défaut via OSPF et possède aussi `ip route 0.0.0.0 0.0.0.0 203.0.113.2 200`. Quand la route statique entre-t-elle dans la table ?**
Uniquement si la route OSPF disparaît. Sa distance administrative de 200 est moins bonne que celle d'OSPF, 110 : c'est une route statique flottante.

**2. Un PC envoie des Router Advertisements sur un port d'accès. Quelle fonction les bloque ?**
RA guard. Le DHCP snooping filtre les messages DHCP, pas les annonces de routeurs IPv6.

**3. Deux commutateurs ont la même priorité pour un VLAN. Lequel devient root bridge ?**
Celui qui a l'adresse MAC la plus basse. Pour choisir vous-même, réglez la priorité.

Si vous avez manqué la première, révisez la sélection des routes : elle compte dans les deux versions.

## S'entraîner sur CertifyQuiz

Aujourd'hui, la [banque de questions CCNA de CertifyQuiz](/fr/certifications/ccna) suit la **v1.1**. Elle convient si vous passez l'examen d'ici au 2 février et reste utile pour la partie commune. Elle ne couvre pas encore les nouveautés citées plus haut : pour celles-ci, partez du programme officiel.

Pour consolider les bases, lisez le [guide du routage](/fr/blog/guide-ccna-routage-routage-statique-routage-dynamique-et-ospf-2026) et le [guide du switching](/fr/blog/guide-ccna-switching-vlan-trunk-stp-et-etherchannel-2026).

## Questions fréquentes

**Un CCNA obtenu avec la v1.1 perd-il sa valeur en février ?**
Non. C'est la même certification, valable jusqu'à sa date d'expiration normale.

**L'examen existe-t-il en français ?**
Vérifiez les langues proposées au moment de réserver : elles peuvent varier selon la version.

**Puis-je utiliser un livre v1.1 pour la v2.0 ?**
Oui pour les sujets communs. Comparez son sommaire au programme v2.0 et complétez ce qui manque.

## Sources

- [Cisco : programme de l'examen CCNA v2.0 (PDF)](https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf)
- [Cisco Learning Network](https://learningnetwork.cisco.com/)
- [CisNet : comparaison entre v1.1 et v2.0](https://www.cisnet.ca/blog/ccna-v2-0-vs-v1-1)

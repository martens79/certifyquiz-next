---
id: 1
lang: en
title: "CCNA v1.1 or v2.0? Which exam to take before February 3, 2027"
slug: ccna-v1-1-or-v2-0-which-exam-to-take
description: "February 2, 2027 is the last day for CCNA v1.1. See the domains side by side, what was added and dropped, and a simple rule for choosing your exam date."
certificazione: ccna
parola_chiave: ccna v2.0
stato: BOZZA NON PUBBLICATA
verificato_il: 2026-12-24
---

# CCNA v1.1 or v2.0? Which exam to take before February 3, 2027

The last day to sit CCNA v1.1 is **February 2, 2027**. From the next day, only v2.0 is available. The code stays 200-301, the exam still lasts 120 minutes, and the two versions never overlap.

You earn the same certification either way. So the useful question isn't which version is worth more. It's which one you can pass with what you already know.

## A simple rule

- **You've covered nearly everything and your mock scores are steady:** book v1.1, with a few days to spare.
- **You're halfway through:** check the calendar. If you can't finish and fit in two full mock exams before the end of January, switch to v2.0.
- **You haven't started:** go straight to v2.0.

Mind the margin. If you fail v1.1 in the final days, your retake will be v2.0, on a different blueprint.

## The domains side by side

| CCNA v1.1 | Weight | CCNA v2.0 | Weight |
|---|---|---|---|
| Network Fundamentals | 20% | Network Infrastructure and Connectivity | 25% |
| Network Access | 20% | Switching and Network Access | 25% |
| IP Connectivity | 25% | IP Routing | 20% |
| IP Services | 10% | Network Services and Security | 20% |
| Security Fundamentals | 15% | (merged into the domain above) | |
| Automation and Programmability | 10% | AI, Network Operations and Management | 10% |

Six domains become five, but the bigger change is in the verbs. Many v2.0 topics ask you to **troubleshoot** where v1.1 asked you to describe or configure.

## What's new

- **OSPFv3 for IPv6**, single area, next to OSPFv2.
- **VRRP** alongside HSRP: you need to read the operational state of both.
- **DNS records**: A, AAAA, CNAME, MX, NS and PTR, starting from a symptom.
- **More Layer 2 protection**: storm control and RA guard.
- **Secure copies** of files and configurations with SFTP and SCP.
- **AI in network operations**: what agents do, and how to pick a suitable prompt.

## What's no longer listed

Among the topics gone from the official list are the TCP versus UDP comparison, topology architectures, QoS, NTP, REST APIs and JSON, and Terraform.

"Not listed" doesn't mean "useless". You can't read a packet capture without knowing how TCP works, and v2.0 expects you to diagnose with one.

## Already studied v1.1? Here's what to add

Less than you might fear. Subnetting, VLANs, trunks, EtherChannel, Rapid PVST+, static routing, OSPF, NAT, ACLs and DHCP all stay at the core. Work in this order:

1. **OSPFv3**: rebuild the OSPF labs you know in IPv6. The configuration changes; the adjacency logic doesn't.
2. **Troubleshooting**: take a working lab, have someone break it, then find the fault with `show`, `ping` and `traceroute`.
3. **VRRP and Layer 2 protection**: a few hours each if HSRP and port security already make sense.
4. **DNS**: practice naming the wrong record from a symptom such as "the site loads, but mail never arrives".
5. **AI and management**: leave it for last. It's 10% of the exam.

## Three questions to check where you stand

**1. A router learns a default route through OSPF and also has `ip route 0.0.0.0 0.0.0.0 203.0.113.2 200`. When does the static route enter the routing table?**
Only when the OSPF route disappears. Its administrative distance of 200 is worse than OSPF's 110, which makes it a floating static route.

**2. Router Advertisements are arriving from a PC on an access port. Which feature blocks them?**
RA guard. DHCP snooping filters DHCP messages, not IPv6 router announcements.

**3. Two switches have the same priority for a VLAN. Which one becomes the root bridge?**
The one with the lowest MAC address. If you want to choose, set the priority yourself.

If you missed the first one, revise route selection. It matters in both versions.

## Practicing on CertifyQuiz

Today, the [CCNA question bank on CertifyQuiz](/certifications/ccna) follows **v1.1**. It suits anyone sitting the exam by February 2, and it still helps with the material both versions share. It doesn't cover the new topics above yet, so use the official blueprint for those.

Not sure where to begin? The [CCNA study path](/study-path/ccna) starts with a test and points to your weak areas. The [networking roadmap](/roadmap-networking) shows what comes before and after CCNA.

## Frequently asked questions

**Does a CCNA earned on v1.1 lose value in February?**
No. It's the same certification, and it stays valid until its normal expiry date.

**Does the price depend on the version?**
Check it when you book, since it also varies by country.

**Can I use a v1.1 book for v2.0?**
Yes, for the shared topics. Compare its table of contents with the v2.0 blueprint and fill in what's missing.

## Sources

- [Cisco: CCNA v2.0 exam topics (PDF)](https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf)
- [Cisco Learning Network](https://learningnetwork.cisco.com/)
- [CisNet: v1.1 and v2.0 compared](https://www.cisnet.ca/blog/ccna-v2-0-vs-v1-1)

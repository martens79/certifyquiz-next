---
id: 9
lang: en
title: "KCNA vs CKA: which Kubernetes certification comes first?"
slug: kcna-vs-cka-which-kubernetes-certification-first
description: "KCNA is a 90-minute multiple-choice test. CKA is two hours of live cluster tasks. Compare them and take a ten-minute check to see where to start."
certificazione: kcna-kubernetes-cloud-native
parola_chiave: kcna vs cka
stato: BOZZA NON PUBBLICATA
verificato_il: 2026-12-24
---

# KCNA vs CKA: which Kubernetes certification comes first?

**KCNA** checks whether you understand Kubernetes. **CKA** checks whether you can run it. One is a multiple-choice test, the other is two hours of tasks on live clusters from a terminal.

You don't need KCNA to take CKA. If you already work with containers and use `kubectl` comfortably, go straight to CKA. If you're still working out what a pod is, KCNA is the better start.

## Side by side

| | KCNA | CKA |
|---|---|---|
| Full name | Kubernetes and Cloud Native Associate | Certified Kubernetes Administrator |
| Format | Multiple choice, online proctored | Hands-on tasks at the command line |
| Duration | 90 minutes | 2 hours |
| Questions | 60 | Varies |
| Pass mark | 75% | 66% |
| Validity | 2 years | 2 years |
| Free retake | Yes | Yes |
| Price in December 2026 | US$250 | US$445 |

KCNA has the higher pass mark, but that doesn't make it harder. Recognizing the right answer and fixing a broken cluster are different skills.

## What KCNA covers

| Domain | Weight |
|---|---|
| Kubernetes Fundamentals | 44% |
| Container Orchestration | 28% |
| Cloud Native Application Delivery | 16% |
| Cloud Native Architecture | 12% |

Nearly half the exam is fundamentals: pods, deployments, services, namespaces and the control plane. If time is short, begin there.

## When KCNA is worth it

- You're coming from another field and want a goal within reach.
- You work in product, presales or management and need to follow what the engineers say.
- You plan to take CKA, but prefer two smaller steps.

There's a bonus. If you've ever held KCNA, passing CKA or CKAD brings it up to date, even if it has expired. Passing CKA without KCNA doesn't give you KCNA, though.

## When to go straight to CKA

- You already administer Linux or containers at work.
- The job you want names CKA.
- You can spend several hours a week on a real cluster.

CKA is a hands-on exam, so reading alone isn't enough preparation. It measures how quickly you solve problems, not how much you remember.

## A ten-minute readiness check

Start a local cluster with minikube or kind, then do this without a step-by-step guide:

1. Create a deployment with three nginx replicas: `kubectl create deployment web --image=nginx --replicas=3`.
2. Expose it inside the cluster: `kubectl expose deployment web --port=80`.
3. Change the image to a tag that doesn't exist and watch what happens.
4. Find the cause with `kubectl describe pod` and `kubectl get events`.
5. Go back to the previous version: `kubectl rollout undo deployment/web`.

Finished in ten minutes? CKA is a sensible target. Stuck at step two? KCNA will give you the base you're missing.

While you watch step three, notice that the old pods keep running. A rolling update won't remove healthy pods until new ones are ready. That single observation answers several exam questions.

## Three KCNA-style questions

**Which component stores the state of the cluster?**
etcd. The API server is the way in, but the data lives in etcd.

**A pod dies and another takes its place. What keeps the number of replicas right?**
The ReplicaSet, usually managed by a Deployment.

**Why use a Service instead of a pod's IP address?**
A pod gets a new IP address when it's recreated. A Service gives clients a stable one.

## Practicing on CertifyQuiz

The [KCNA page](/certifications/kcna-kubernetes-cloud-native) has more than 200 questions and a timed simulation, multiple choice like the KCNA exam.

CertifyQuiz doesn't prepare you for CKA's hands-on tasks. For those you need a cluster and plenty of terminal time. If Linux itself is new to you, begin with [LFS101](/certifications/lfs101). The [cloud roadmap](/roadmap-cloud) shows how Kubernetes fits with the major cloud certifications.

## Frequently asked questions

**Do I need to program for KCNA?**
No. Being able to read YAML and use the command line helps.

**What about CKAD?**
CKAD is the hands-on exam for people who build and deploy applications on Kubernetes. Choose it over CKA if you write software rather than run clusters.

**How long does preparation take?**
With some technical background, allow three to six weeks for KCNA. CKA takes several months of practice if you're starting from zero.

## Sources

- [CertDirectory: KCNA format and domains](https://certdirectory.io/blog/kcna-exam-guide-domains-format-and-a-four-week-plan)
- [Gnoseed: KCNA and CKA compared](https://gnoseed.com/guides/kcna-vs-cka)
- [Linux Foundation certification catalog](https://training.linuxfoundation.org/certification-catalog/)
- [Linux Foundation: CARE renewal program](https://training.linuxfoundation.org/care-program/)

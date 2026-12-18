# Point d'entrée unique du dépôt. Les trois projets ont leurs propres scripts
# npm ; ce fichier les enchaîne pour que la vérification complète tienne en une
# commande, identique en local et en intégration continue.

.DEFAULT_GOAL := help
SHELL := /bin/bash

# Base jetable des tests d'intégration. Le port est volontairement inhabituel :
# il ne doit entrer en conflit ni avec un PostgreSQL local ni avec la pile Docker.
BASE_TEST := salon-tests
PORT_TEST := 55432
URL_TEST  := postgresql://salon:salon@localhost:$(PORT_TEST)/salon_test?schema=public

TITRE := \033[1;36m
OK    := \033[1;32m
FIN   := \033[0m

define etape
	@printf "\n$(TITRE)▸ %s$(FIN)\n" $(1)
endef

# Les dépendances sont une condition de presque toutes les cibles. Les déclarer
# par leur dossier plutôt que par une cible fictive laisse make décider : il
# n'installe que si `node_modules` manque ou si le verrou est plus récent, et
# `make verify` fonctionne donc sur un dépôt fraîchement cloné.
DEPS := api/node_modules web/node_modules mobile/node_modules

api/node_modules: api/package-lock.json
	@printf "$(TITRE)▸ Dépendances — API$(FIN)\n"
	@cd api && npm ci
	@touch $@

web/node_modules: web/package-lock.json
	@printf "$(TITRE)▸ Dépendances — web$(FIN)\n"
	@cd web && npm ci
	@touch $@

mobile/node_modules: mobile/package-lock.json
	@printf "$(TITRE)▸ Dépendances — mobile$(FIN)\n"
	@cd mobile && npm ci
	@touch $@

.PHONY: help install verify lint typecheck test e2e integration build openapi race up down logs seed clean

help: ## Affiche cette aide
	@printf "\n$(TITRE)Salon Éclat — réservation de créneaux$(FIN)\n\n"
	@grep -E '^[a-z0-9-]+:.*?## ' $(MAKEFILE_LIST) \
		| awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}'
	@printf "\n"

install: $(DEPS) ## Installe les dépendances manquantes des trois projets

verify: $(DEPS) versions lint typecheck test e2e build ## Vérification complète, sans base ni conteneur
	@printf "\n$(OK)✓ Tout est vert.$(FIN)\n\n"

versions: ## Confronte la version de Node des images Docker à celle du .nvmrc
	$(call etape,"Version de Node")
	@./scripts/verifie-version-de-node.sh

lint: $(DEPS) ## Analyse statique des trois projets
	$(call etape,"Lint — API")
	@cd api && npm run lint
	$(call etape,"Lint — web")
	@cd web && npm run lint
	$(call etape,"Lint — mobile")
	@cd mobile && npm run lint

typecheck: $(DEPS) ## Vérification des types des trois projets
	$(call etape,"Types — API")
	@cd api && npm run typecheck
	$(call etape,"Types — web")
	@cd web && npm run typecheck
	$(call etape,"Types — mobile")
	@cd mobile && npm run typecheck

test: $(DEPS) ## Tests unitaires des trois projets
	$(call etape,"Tests — API")
	@cd api && npm test
	$(call etape,"Tests — web")
	@cd web && npm test
	$(call etape,"Tests — mobile")
	@cd mobile && npm test

e2e: $(DEPS) ## Tests de bout en bout de l'API, contrat OpenAPI compris
	$(call etape,"Bout en bout — API")
	@cd api && npm run test:e2e

build: $(DEPS) ## Compile l'API et l'interface web
	$(call etape,"Compilation — API")
	@cd api && npm run build
	$(call etape,"Compilation — web")
	@cd web && npm run build

integration: api/node_modules ## Tests d'intégration sur un vrai PostgreSQL, monté puis détruit
	$(call etape,"PostgreSQL jetable")
	@docker rm -f $(BASE_TEST) >/dev/null 2>&1 || true
	@docker run -d --name $(BASE_TEST) \
		-e POSTGRES_USER=salon -e POSTGRES_PASSWORD=salon -e POSTGRES_DB=salon_test \
		-p 127.0.0.1:$(PORT_TEST):5432 postgres:17-alpine >/dev/null
	@until docker exec $(BASE_TEST) pg_isready -U salon -q; do sleep 1; done
	$(call etape,"Migrations")
	@cd api && DATABASE_URL='$(URL_TEST)' npm run db:deploy
	$(call etape,"Tests d'intégration")
	@cd api && DATABASE_URL='$(URL_TEST)' npm run test:integration; \
		code=$$?; docker rm -f $(BASE_TEST) >/dev/null; exit $$code

openapi: $(DEPS) ## Régénère api/openapi.json à partir du code
	$(call etape,"Contrat OpenAPI")
	@cd api && npm run openapi

race: ## Rejoue la course à la réservation sur la pile démarrée
	@node scripts/course-creneau.mjs

up: ## Démarre la pile complète (base, API, interface web)
	@docker compose up -d --build
	@printf "\n$(OK)✓ Interface web : http://localhost:5173$(FIN)\n"
	@printf "$(OK)✓ API           : http://localhost:3000$(FIN)\n"
	@printf "$(OK)✓ Documentation : http://localhost:3000/docs$(FIN)\n\n"

down: ## Arrête la pile et supprime les volumes
	@docker compose down -v

logs: ## Suit les journaux de la pile
	@docker compose logs -f

seed: ## Remplit l'agenda dans la pile démarrée
	@docker compose exec api npm run db:seed

clean: ## Supprime les artefacts de compilation et les dépendances
	@rm -rf api/dist api/node_modules web/dist web/node_modules mobile/node_modules

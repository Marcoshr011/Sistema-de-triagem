# 🏥 MedFlow Triagem

> Sistema web de **classificação de risco e gestão de fila de pronto-atendimento** baseado no **Protocolo de Manchester**, com controle de acesso por perfil e trilha de auditoria imutável.

**🔗 Live Demo:** [https://marcoshr011.github.io/Sistema-de-triagem/](https://marcoshr011.github.io/Sistema-de-triagem/) *(placeholder — ativar GitHub Pages)*

---

## 📌 O problema

Em unidades de pronto-atendimento, a ordem de chegada **não** é um critério seguro de atendimento. Na prática, as equipes enfrentam:

- **Pacientes graves esperando atrás de casos leves**, porque a fila ainda é controlada em papel, planilha ou "de cabeça".
- **Classificação de risco inconsistente** entre profissionais e turnos, sem critérios objetivos para os sinais vitais.
- **Pouca visibilidade do tempo de espera** em relação ao tempo-alvo de cada prioridade.
- **Ausência de rastreabilidade**: quem triou, quem reclassificou e quando o atendimento começou.

O **MedFlow Triagem** resolve isso centralizando recepção, triagem e atendimento médico em uma única fila **ordenada por gravidade**, com alertas automáticos para sinais vitais críticos, indicadores em tempo real e registro de auditoria de cada ação.

---

## 📸 Screenshots

| Fila de atendimento | Triagem | Logs de auditoria | Ficha clínica |
|---|---|---|---|
| ![Fila](docs/screenshots/queue.png) | ![Triagem](docs/screenshots/triage.png) | ![Auditoria](docs/screenshots/audit.png) | ![Ficha](docs/screenshots/record.png) |

*(adicione as imagens em `docs/screenshots/`)*

---

## ✨ Funcionalidades

- Cadastro de chegada de pacientes (recepção).
- Triagem com sinais vitais, queixa, escala de dor e nível de consciência, com **sugestão de prioridade em tempo real**.
- Fila priorizada por cor e ordem de chegada, com destaque para **casos críticos** e **espera acima do limite**.
- Indicadores: total na fila, críticos e tempo máximo de espera.
- **Logs de auditoria** em tabela cronológica.
- **Ficha clínica resumida** imprimível (`window.print()`).
- **Resetar Demo**: restaura os dados iniciais para testes.
- Interface em alto contraste, acessível (ARIA, foco visível, `prefers-reduced-motion`, `forced-colors`).

---

## 🧱 Arquitetura

Aplicação **100% client-side**: HTML5, CSS3 (Flex/Grid) e **JavaScript Vanilla com ES Modules**, sem frameworks nem build. Os dados ficam no `localStorage`.

```
src/
├── main.js                 # Orquestração: eventos, perfil ativo e renderização
├── services/
│   ├── triageEngine.js     # Regras de negócio (Manchester), puras e sem DOM
│   └── storageService.js   # Persistência (localStorage), fila e auditoria
├── ui/
│   ├── queueView.js        # Fila, métricas e ações por perfil
│   ├── triageModal.js      # Formulário de triagem
│   ├── auditModal.js       # Tabela de logs de auditoria
│   └── patientRecord.js    # Ficha clínica imprimível
├── utils/
│   ├── format.js           # Formatação e escape de HTML
│   ├── auditFormat.js      # Rótulos PT-BR de perfis e ações
│   └── mockData.js         # Pacientes de demonstração
└── styles/main.css         # Tema de alto contraste e regras de impressão
```

```mermaid
flowchart LR
  UI["ui/ (renderização DOM)"] --> Main["main.js"]
  Main --> Storage["services/storageService.js"]
  Main --> UI
  Storage --> Engine["services/triageEngine.js"]
  Storage --> LS[("localStorage")]
```

| Camada | Responsabilidade |
|---|---|
| **Regras de negócio** (`triageEngine.js`) | Funções puras: validação de sinais vitais, gatilhos críticos, cálculo do nível e ordenação. Testáveis sem navegador. |
| **Persistência** (`storageService.js`) | Pacientes, fila, mudanças de status e log de auditoria append-only. Única camada que acessa o `localStorage`. |
| **UI** (`src/ui/`) | Apenas renderiza e captura eventos; nunca grava dados direto. |

Convenções: código em inglês (camelCase), textos da interface em PT-BR e no máximo 200 linhas por arquivo.

---

## 🚦 Protocolo de Manchester (implementação simplificada)

| Nível | Cor | Tempo-alvo |
|---|---|---|
| Emergência | 🔴 Vermelho | Imediato (0 min) |
| Muito urgente | 🟠 Laranja | 10 min |
| Urgente | 🟡 Amarelo | 60 min |
| Pouco urgente | 🟢 Verde | 120 min |
| Não urgente | 🔵 Azul | 240 min |

**Gatilhos críticos de sinais vitais:**

| Parâmetro | Crítico se |
|---|---|
| SatO2 | < 90% |
| PAS | < 90 ou > 180 mmHg |
| FC | < 50 ou > 130 bpm |
| Temperatura | > 39,5 °C ou < 35 °C |

**Regra de decisão:**

1. **Vermelho**: paciente não responsivo **ou** 2 ou mais gatilhos críticos.
2. **Laranja**: 1 gatilho crítico **ou** dor ≥ 8.
3. **Amarelo**: 2 ou mais sinais alterados (faixa de atenção) **ou** dor ≥ 5.
4. **Verde**: 1 sinal alterado **ou** dor ≥ 1.
5. **Azul**: todos os parâmetros normais.

A fila é ordenada por **gravidade** e, dentro do mesmo nível, por **ordem de chegada**. Pacientes ainda não triados aparecem primeiro, para que sejam classificados.

> ⚠️ Projeto educacional/demonstrativo. Não substitui o protocolo oficial nem o julgamento clínico.

---

## 🔐 Controle de acesso por perfil (RBAC)

O perfil ativo é escolhido no cabeçalho e define o que cada profissional vê e pode fazer:

| Perfil | Permissões |
|---|---|
| **Recepção** | Cadastrar chegada de pacientes; visualizar a fila. |
| **Enfermagem** | Triar e reclassificar pacientes. |
| **Médico** | Iniciar e finalizar atendimento. |

Todos os perfis podem abrir a **Ficha clínica** e os **Logs de auditoria**. As ações de escrita no serviço exigem um perfil responsável (`requireRole`).

> ℹ️ Na demo, o perfil é simulado no front-end. Em produção, a autorização precisa ser feita no servidor, com autenticação real.

---

## 📜 Trilha de auditoria

Toda triagem e mudança de status grava um registro **imutável** (`Object.freeze`, append-only):

```js
{ timestamp, role, action, patientId }
// ex.: { action: "TRIAGE:RED" } | { action: "STATUS:WAITING->IN_CARE" }
```

Os logs podem ser consultados em **Logs de Auditoria** (tabela cronológica) e aparecem no histórico de cada **Ficha clínica**. O **Resetar Demo** existe só para testes: ele limpa os dados, mas registra um evento `DEMO_RESET` como primeira entrada do novo log.

---

## ▶️ Como rodar localmente

Como o projeto usa ES Modules, ele precisa ser servido por HTTP (abrir o `index.html` direto via `file://` não funciona).

```bash
git clone https://github.com/Marcoshr011/Sistema-de-triagem.git
cd Sistema-de-triagem

# Opção 1: Python
python3 -m http.server 8080

# Opção 2: Node
npx serve .
```

Acesse `http://localhost:8080` (ou a porta indicada). Os pacientes de demonstração são carregados automaticamente.

**Deploy no GitHub Pages:** *Settings → Pages → Deploy from branch → `main` / root*.

---

## 🛠️ Stack

HTML5 · CSS3 (Flexbox/Grid, variáveis de alto contraste) · JavaScript ES Modules · localStorage

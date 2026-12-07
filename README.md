# 🏥 MedFlow Triagem

> Sistema web de **classificação de risco e gestão de fila de pronto-atendimento** baseado no **Protocolo de Manchester**, com controle de acesso por perfil e trilha de auditoria imutável.

**🔗 Demonstração Online (GitHub Pages):** [https://marcoshr011.github.io/Sistema-de-triagem/](https://marcoshr011.github.io/Sistema-de-triagem/)

---

## 📌 Problema resolvido

Em unidades de pronto-atendimento, atender apenas por ordem de chegada coloca pacientes graves em risco. Na operação clínica, as equipes enfrentam:

- **Pacientes graves aguardando atrás de casos leves**, por falta de priorização automatizada.
- **Classificação inconsistente** entre profissionais e turnos, sem validação objetiva dos sinais vitais.
- **Falta de visibilidade do tempo de espera** frente ao limite de cada nível de risco.
- **Ausência de rastreabilidade** sobre quem triou, reclassificou ou iniciou o atendimento.

O **MedFlow Triagem** centraliza recepção, triagem e atendimento médico em uma única fila **ordenada por gravidade e tempo de chegada**, com alertas automáticos de sinais vitais críticos e registro de auditoria.

---

## 📸 Preview

![Preview](./docs/preview.png)

---

## ✨ Funcionalidades

- **Protocolo de Manchester (5 níveis):** classificação automática em **Vermelho** (0 min), **Laranja** (10 min), **Amarelo** (60 min), **Verde** (120 min) e **Azul** (240 min), considerando sinais vitais, escala de dor e nível de consciência.
- **Alertas de sinais vitais críticos:** detecção automática de parâmetros críticos (`SatO2 < 90%`, `PAS < 90 ou > 180 mmHg`, `FC < 50 ou > 130 bpm`, `Temperatura > 39,5 °C ou < 35 °C`) com destaque visual na fila e na triagem.
- **Perfis de acesso (Recepção, Enfermagem e Médico):** cada perfil enxerga e executa apenas as ações da sua etapa (cadastro de chegada, triagem/reclassificação e início/finalização do atendimento).
- **Logs de Auditoria:** tabela cronológica imutável (`timestamp`, `role`, `action`, `patientId`) acessível pelo cabeçalho.
- **Ficha Clínica Resumida:** modal por paciente com identificação, classificação Manchester, sinais vitais, histórico de auditoria e impressão (`window.print()`).
- **Resetar Demo:** botão no cabeçalho (com confirmação) para limpar o `localStorage` e restaurar os pacientes iniciais.

---

## 🧱 Arquitetura modular

Aplicação **100% client-side** em **HTML5**, **CSS3** (Flexbox/Grid, alto contraste) e **JavaScript Vanilla com ES Modules**, sem frameworks ou etapas de build.

```text
src/
├── main.js                 # Orquestração: eventos, perfil ativo e renderização
├── models/                 # Schemas e estruturas de domínio
├── services/
│   ├── triageEngine.js     # Regras puras do Protocolo de Manchester (sem DOM)
│   └── storageService.js   # Persistência em localStorage, fila e auditoria append-only
├── ui/
│   ├── queueView.js        # Renderização da fila, métricas e ações por perfil
│   ├── triageModal.js      # Modal de classificação de risco
│   ├── auditModal.js       # Modal com tabela cronológica de auditoria
│   └── patientRecord.js    # Modal de ficha clínica imprimível
├── utils/
│   ├── format.js           # Formatação de datas, idades e escape HTML
│   ├── auditFormat.js      # Rótulos PT-BR de perfis e ações
│   └── mockData.js         # Dados iniciais de demonstração
└── styles/main.css         # Tema de alto contraste, layout responsivo e @media print
```

---

## ▶️ Como rodar localmente

Como o projeto utiliza **ES Modules**, é necessário servi-lo via servidor HTTP local (abrir `index.html` diretamente com `file://` é bloqueado pelo navegador).

```bash
git clone https://github.com/Marcoshr011/Sistema-de-triagem.git
cd Sistema-de-triagem

# Opção 1: Python
python3 -m http.server 8080

# Opção 2: Node.js
npx serve .
```

Acesse `http://localhost:8080` (ou a porta exibida no terminal). Os dados de demonstração são carregados automaticamente na primeira execução.

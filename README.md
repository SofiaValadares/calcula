# Calcula

Calculadora e conversores em uma única aplicação web, com histórico persistente e interface em tons de azul.

**Acesse online:** [https://calcula.sofiavcav.dev/](https://calcula.sofiavcav.dev/)

## Funcionalidades

### Calculadora
- Calculadora padrão com teclado numérico
- Histórico de operações (até 50 itens, salvos no navegador)

### Medidas
- Conversão entre mm, cm, m, km, ml e l na mesma lista
- Conversão entre categorias (ex.: metro ↔ litro, via equivalência cúbica)
- Conversão em tempo real e histórico clicável para restaurar valores

### Porcentagem
- Frase editável: *“O valor X de Y unidades equivale a Z%”*
- Configuração de prioridade por campo (o que recalcular ao editar cada valor)
- Histórico com restauração ao clicar

### Unidades visuais
- Conversão entre px, cm, mm, polegadas, pt, rem, em e dp (Android)
- Configuração de DPI e fonte base para REM/EM
- Atalhos de DPI (web, impressão, Retina, alta qualidade)

### Bases numéricas
- Base de origem configurável (2 a 36)
- Atalhos para bases clássicas: binário, octal, decimal e hexadecimal
- Resultados personalizáveis (adicionar ou remover bases)
- Conversão automática do valor ao trocar a base de origem
- Validação visual da base de origem

## Tecnologias

- [Angular](https://angular.dev/) 21
- TypeScript
- SCSS
- `localStorage` para persistência do histórico

## Pré-requisitos

- [Node.js](https://nodejs.org/) (LTS recomendado)
- npm

## Instalação e execução local

```bash
git clone <url-do-repositorio>
cd calcula
npm install
npm start
```

Abra [http://localhost:4200/](http://localhost:4200/). A aplicação recarrega automaticamente ao alterar os arquivos.

## Scripts

| Comando        | Descrição                          |
|----------------|------------------------------------|
| `npm start`    | Servidor de desenvolvimento        |
| `npm run build`| Build de produção em `dist/`       |
| `npm test`     | Testes unitários (Vitest)          |

## Build de produção

```bash
npm run build
```

Os artefatos ficam em `dist/calcula/`. Publique o conteúdo dessa pasta no seu provedor de hospedagem estática.

## Deploy

A versão publicada está disponível em:

**[https://calcula.sofiavcav.dev/](https://calcula.sofiavcav.dev/)**

## Estrutura do projeto

```
src/
  app/
    app.ts      # Lógica e estado da aplicação
    app.html    # Template principal
    app.scss    # Estilos do componente raiz
  styles.scss   # Design system global (tokens azuis, scrollbars)
public/         # Favicon e assets estáticos
```

## Licença

Consulte o arquivo `LICENSE` no repositório, se existir.

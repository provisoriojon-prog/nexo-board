# NEXO MOBILE — PWA

A revisão desta distribuição é `68db40899864b742f335`. Consulte [nexo-release.json](nexo-release.json) para confirmar o número da versão, o destino e os hashes.

## Instalar e atualizar

Abra o endereço do GitHub Pages no Safari. Para instalar, use **Compartilhar → Adicionar à Tela de Início**. Abra o app pelo ícone e aguarde o preparo offline.

Para atualizar uma instalação existente, abra **Arquivos → Atualizar app** com internet. Aguarde o app recarregar. Se a instalação for antiga e a interface permanecer igual, feche e reabra pelo ícone ainda com internet. Mantenha os dados do site e a instalação.

A biblioteca e o cache ficam separados por endereço. Ao migrar de outro endereço, importe ou sincronize os dados uma vez. Guarde uma cópia dos pacotes. Para importar, escolha **Arquivos → Pacote ZIP** ou **Arquivos → Placa .sbnx**.

## Monitor super ultrawide

A partir da versão 100, ao maximizar a janela em uma tela 32∶9 com mouse, a barra central oferece **Mapa 2D**, **2D + 3D** e **Só 3D**. Em **2D + 3D**, selecionar uma peça em uma vista localiza a peça na outra. Use **Esquemático** para consultar também o PDF quando houver um disponível para o aparelho.

Arraste a divisão para ajustar as larguras. Dois cliques na divisão voltam ao meio. Com a divisão em foco, as setas ajustam a largura e Enter centraliza. A última proporção e as larguras dos painéis ficam salvas neste navegador. Encaixar a janela em metade da tela ou mover para um monitor convencional restaura o layout habitual.

## Placa 3D

A partir da versão 99, **Exibição → 3D** abre a montagem realista. O link com `#3d` também abre esse modo ao iniciar um mapa. Desative **Realista** para consultar a vista técnica. **Componentes** mostra ou oculta os corpos das peças.

- Arraste para girar. Use dois dedos para mover e ampliar. No computador, use a roda para ampliar e arraste com o botão direito para mover.
- **Frente**, **Verso** e **Enquadrar** ajustam a câmera. O giro automático para quando você começa a arrastar.
- Se o mapa tiver duas placas com contatos compatíveis, escolha **Conjunto** no seletor e use **Juntar** ou **Separar**. A moldura aparece quando o desenho tem um contorno fechado.
- Em uma placa individual, selecione uma rede com trilhas registradas e toque em **Raio X** para ver os trechos disponíveis. A profundidade é ilustrativa. Lacunas no desenho não comprovam defeitos elétricos.
- As posições e as gravações disponíveis vêm do mapa. As alturas, os materiais e os detalhes mecânicos são estimativas. Posições sem identificação suficiente permanecem com os pads.

O esquemático permite buscar linhas e componentes e sincronizar a seleção com o mapa. No iPhone em modo paisagem, a escala é de 60%. O editor continua exclusivo do desktop.

## Publicação

Em **Settings → Pages → Source**, use **GitHub Actions**. O fluxo publica `main` e também pode ser iniciado manualmente. O projeto usa URLs relativas em `/nexo-board/`. Execute `node build-pages.mjs` com Node 22 e Python 3 para validar e gerar `_site`.

Os ZIPs `assets-*.zip` contêm os recursos da prévia, bibliotecas e índices dos PDFs. A geração verifica o tamanho e o SHA-256 de cada arquivo. O cache offline inclui os módulos 3D e os índices `schematics-nets`.

## Fonte compartilhada

No projeto principal, edite `site-iphone11/app` e use `tools/ecosystem/release.mjs` para gerar desktop, site e PWA juntos. Este repositório contém a distribuição publicável com JavaScript e CSS legíveis. Leve eventuais correções também à fonte canônica antes de gerar outra versão.

O desktop conserva a biblioteca local. Sites fornece o serviço de conexão. Pages hospeda a PWA estática. A conexão NEX-32 e a sincronização pela internet continuam usando o serviço público configurado.

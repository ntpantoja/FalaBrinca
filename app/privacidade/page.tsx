import Link from "next/link";
export default function Privacy() {
  return (
    <main className="adult-panel">
      <Link className="brand" href="/">
        FalaBrinca
      </Link>
      <h1>
        Política de
        <br />
        Privacidade
      </h1>
      <p>
        Esta política explica quais dados o FalaBrinca coleta, para que usa
        cada um e como o responsável pode pedir acesso, correção ou exclusão.
        Ela segue a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 —
        LGPD), incluindo as regras específicas para dados de crianças. Ao
        criar uma conta, o responsável declara que leu esta política e os{" "}
        <Link href="/termos">Termos de Uso</Link>.
      </p>
      <h2>Quem trata os seus dados</h2>
      <p>
        Controlador: Neto Pantoja, pessoa física. CNPJ: não aplicável — o
        controlador é pessoa física e não possui CNPJ. Endereço: Rua dos
        Pariquis, 3145, Apto 502, Belém, Pará, CEP 66033-590. Canal de
        atendimento: suporte@falabrinca.com.br.
        Encarregado de dados (LGPD): Neto Pantoja, pessoa física, pelo
        mesmo canal de atendimento.
      </p>
      <h2>Dados de crianças — proteção especial (LGPD, art. 14)</h2>
      <p>
        O FalaBrinca é feito para crianças de 3 a 5 anos, mas o cadastro é
        feito somente pelo responsável legal, maior de 18 anos. Da criança,
        pedimos somente o primeiro nome, para personalizar as boas-vindas, e
        só com o consentimento explícito do responsável, dado no cadastro.
      </p>
      <p>
        Não pedimos sobrenome, data de nascimento, foto ou gravação de voz
        da criança. Não gravamos a voz das crianças, não verificamos a
        pronúncia e não fazemos diagnóstico. Não use o e-mail da criança no
        cadastro. Os dados da criança são usados apenas para o funcionamento
        do aplicativo e nunca para publicidade direcionada a ela.
      </p>
      <h2>Quais dados coletamos e para quê</h2>
      <p>
        E-mail e credenciais de autenticação do responsável, tratados pelo
        Supabase, para criar e proteger a conta. Nome do responsável e
        primeiro nome da criança, para personalizar o acesso, com
        consentimento do responsável. Identificadores do cliente e da
        assinatura, status, recebimentos, reembolsos e datas, para gerenciar
        o acesso pago. Dispositivos cadastrados (identificador aleatório
        protegido e nome do navegador/sistema), último acesso e contagem de
        logins, para o limite de até três dispositivos por conta. O pagamento
        é processado pelo Stripe; os dados de cartão não passam pelo
        FalaBrinca.
      </p>
      <p>
        Estrelas, palavras praticadas, seleções, tempo ativo, sessões, metas
        e favoritos são sincronizados com a sua conta quando há conexão; sem
        conexão, ficam apenas neste navegador até a próxima sincronização e
        podem ser apagados na área dos adultos ou ao limpar os dados do
        site. A voz das palavras é oferecida pelo navegador/dispositivo e
        pode usar serviços do fabricante.
      </p>
      <h2>Com quem compartilhamos</h2>
      <p>
        Supabase (autenticação e banco de dados), Stripe (pagamento e gestão
        da assinatura) e a hospedagem do aplicativo tratam dados conforme as
        suas próprias políticas. Não vendemos dados pessoais. Não
        compartilhamos dados com terceiros para publicidade.
      </p>
      <h2>Seus direitos (LGPD, art. 18)</h2>
      <p>
        O responsável pode confirmar a existência de tratamento, acessar os
        dados, corrigir dados incompletos ou desatualizados e pedir a
        eliminação dos dados pessoais, incluindo os nomes cadastrados — os
        nomes podem ser apagados diretamente na área da conta. Para os
        demais pedidos, escreva para o canal de atendimento informado acima,
        indicando o e-mail da conta. Respondemos em prazo razoável e podemos
        pedir uma confirmação de identidade para proteger a conta.
      </p>
      <h2>Segurança e retenção</h2>
      <p>
        Os dados ficam em serviços com controle de acesso e são guardados
        apenas pelo tempo necessário para prestar o serviço, cumprir
        obrigações legais e resolver disputas de pagamento. A sessão de login
        é mantida no navegador até sair ou expirar. Não compartilhe o
        dispositivo com sua conta aberta. As páginas de cadastro e os dados
        privados não são armazenados no cache offline.
      </p>
      <h2>Alterações desta política</h2>
      <p>
        Podemos atualizar esta política; a versão vigente estará sempre
        nesta página, com a data da última atualização. Mudanças relevantes
        serão comunicadas na área da conta.
      </p>
      <p>Última atualização: 6 de dezembro de 2026.</p>
      <Link className="back" href="/termos">
        Termos de Uso
      </Link>
      <Link className="back" href="/informacoes">
        Uso, privacidade e assinatura
      </Link>
      <Link className="back" href="/conta">
        Voltar à área dos responsáveis
      </Link>
    </main>
  );
}

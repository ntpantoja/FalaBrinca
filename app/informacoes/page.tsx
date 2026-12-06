import Link from "next/link";
export default function Information() {
  return (
    <main className="adult-panel">
      <Link className="brand" href="/">
        FalaBrinca
      </Link>
      <h1>
        Uso, privacidade
        <br />e assinatura
      </h1>
      <p>
        Os <Link href="/termos">Termos de Uso</Link> e a{" "}
        <Link href="/privacidade">Política de Privacidade</Link> completos
        estão publicados nestas páginas. A identificação jurídica do
        responsável pelo serviço e o canal de atendimento ainda estão sendo
        confirmados pelo proprietário — veja a seção “Quem é o responsável
        pelo FalaBrinca” abaixo.
      </p>
      <h2>Uma experiência educativa</h2>
      <p>
        As brincadeiras são destinadas a crianças de 3 a 5 anos com
        acompanhamento de um adulto. Nas atividades iniciais, a criança ouve a
        palavra, é convidada a repetir e seleciona a imagem. Não gravamos voz,
        fazemos diagnóstico ou avaliamos a pronúncia. O aplicativo não substitui
        avaliação ou terapia fonoaudiológica.
      </p>
      <h2>Conta do responsável</h2>
      <p>
        O cadastro é exclusivo para maiores de 18 anos. E-mail e credenciais de
        autenticação são tratados pelo Supabase. Após confirmar o acesso,
        pedimos o nome do responsável e somente o primeiro nome da criança para
        personalizar as boas-vindas, mediante autorização explícita do
        responsável legal. Não pedimos sobrenome, data de nascimento, foto ou
        gravação de voz da criança. Não use o e-mail da criança no cadastro. O
        acesso com Google usa a conta do adulto. Você pode editar ou apagar os
        nomes na área da conta.
      </p>
      <h2>Planos e cancelamento</h2>
      <p>
        Há duas opções: R$ 19,90 por mês com renovação automática ou R$ 179,90
        por ano, cobrados de uma vez, com renovação anual automática. O anual
        não é parcelado: equivale a R$ 14,99/mês, cerca de 25% de desconto em
        relação ao mensal. Criar conta não gera cobrança. A compra só é realizada
        ao confirmar no checkout seguro do Stripe. Os métodos disponíveis
        aparecem nessa etapa.
      </p>
      <p>
        Os dois planos começam com 7 dias grátis, depois R$ 19,90/mês ou
        R$ 179,90/ano. Cancele quando quiser, sem pagar nada no teste. Durante
        o teste, o acesso à biblioteca já está liberado e nenhum valor é
        cobrado; se não cancelar até o fim dos 7 dias, a cobrança do plano
        escolhido começa automaticamente.
      </p>
      <p>
        O acesso às atividades exige cadastro/login e assinatura ativa ou passe
        antigo de 12 meses válido. Cada conta pode cadastrar até três
        dispositivos; cada navegador ou perfil conta como um dispositivo. É
        possível desconectar aparelhos pela tela Dispositivos. As verificações
        no servidor bloqueiam novas consultas de atividades em aparelhos
        desconectados. A biblioteca é organizada em oito categorias —
        Animais, Alimentos, Cores, Objetos, Emoções, Transportes, Ações e
        Natureza —, em três níveis de dificuldade. O proprietário pode atualizar
        o conteúdo. O cancelamento é feito em Minha conta → Gerenciar assinatura
        e cancelamento. Ao cancelar a renovação, você mantém acesso pelo período
        já pago. Falhas de pagamento podem suspender o conteúdo de assinantes.
      </p>
      <p>
        O cancelamento da renovação não gera reembolso automático. Direitos
        legais aplicáveis, incluindo o direito de arrependimento quando cabível,
        devem ser atendidos pelo responsável pelo serviço.
      </p>
      <h2>Dados e armazenamento</h2>
      <p>
        Estrelas, palavras praticadas, seleções, tempo ativo, sessões, metas e
        favoritos ficam apenas neste navegador, não são sincronizados com a
        conta e podem ser apagadas na área dos adultos ou ao limpar os dados do
        site. A sessão de login é mantida no navegador até sair ou expirar. Não
        compartilhe o dispositivo com sua conta aberta.
      </p>
      <p>
        O Stripe processa o pagamento; os dados de cartão não passam pelo
        FalaBrinca. O sistema guarda identificadores do cliente e da assinatura,
        status, recebimentos, reembolsos e datas para gerenciar acesso. Também
        são registrados dispositivos (identificador aleatório protegido e nome
        do navegador/sistema), último acesso e contagem de logins acompanhados,
        visíveis somente na própria conta e no painel do proprietário. Não
        usamos impressão digital do aparelho nem armazenamos endereço IP para
        esse controle. Supabase, Stripe e a hospedagem tratam dados conforme
        suas próprias políticas. A voz das palavras é oferecida pelo
        navegador/dispositivo e pode usar serviços do fabricante.
      </p>
      <h2>Quem é o responsável pelo FalaBrinca</h2>
      <p>
        Responsável pelo serviço: [NOME / RAZÃO SOCIAL — a preencher]. CNPJ:
        [CNPJ — a preencher]. Endereço: [ENDEREÇO — a preencher]. Canal de
        atendimento: [E-MAIL DE ATENDIMENTO — confirmar se
        suporte@falabrinca.com.br é atendido]. Esses dados ainda são
        provisórios e serão confirmados pelo proprietário antes da abertura
        comercial. Para dúvidas sobre assinatura, cancelamento e reembolso,
        consulte também os <Link href="/termos">Termos de Uso</Link>.
      </p>
      <h2>Instalação e conexão</h2>
      <p>
        Cadastro, pagamento e todas as atividades exigem conexão para validar a
        assinatura. As páginas de cadastro e os dados privados não são
        armazenados no cache offline. Informações da conta e respostas
        financeiras não são guardadas no cache offline.
      </p>
      <Link className="back" href="/conta">
        Voltar à área dos responsáveis
      </Link>
      <Link className="back" href="/atividades">
        Voltar às brincadeiras
      </Link>
    </main>
  );
}

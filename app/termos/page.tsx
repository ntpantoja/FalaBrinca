import Link from "next/link";
export default function Terms() {
  return (
    <main className="adult-panel">
      <Link className="brand" href="/">
        FalaBrinca
      </Link>
      <h1>
        Termos de Uso
        <br />
        do FalaBrinca
      </h1>
      <p>
        Estes termos valem para o uso do FalaBrinca, aplicativo educativo
        visual de linguagem para crianças de 3 a 5 anos, com acompanhamento
        de um adulto. Ao criar uma conta, o responsável declara que leu e
        concorda com estes termos e com a{" "}
        <Link href="/privacidade">Política de Privacidade</Link>.
      </p>
      <h2>Quem é o responsável pelo serviço</h2>
      <p>
        Responsável pelo serviço: Neto Pantoja, pessoa física. CNPJ: não
        aplicável — o responsável é pessoa física e não possui CNPJ.
        Endereço: Rua dos Pariquis, 3145, Apto 502, Belém, Pará, CEP
        66033-590. Canal de atendimento:
        suporte@falabrinca.com.br.
      </p>
      <h2>O que é o FalaBrinca</h2>
      <p>
        O FalaBrinca oferece brincadeiras visuais de linguagem: a criança
        ouve a palavra, é convidada a repetir e seleciona a imagem. Não
        gravamos voz, não fazemos diagnóstico e não avaliamos a pronúncia. O
        aplicativo não substitui avaliação ou terapia fonoaudiológica. O uso
        das atividades por crianças deve ter acompanhamento de um adulto.
      </p>
      <h2>Cadastro</h2>
      <p>
        O cadastro é exclusivo para maiores de 18 anos, com e-mail próprio —
        não use o e-mail da criança. Após confirmar o acesso, pedimos o nome
        do responsável e somente o primeiro nome da criança, para
        personalizar as boas-vindas, mediante autorização explícita do
        responsável legal. Você pode editar ou apagar os nomes na área da
        conta. Cada conta pode cadastrar até três dispositivos; cada navegador
        ou perfil conta como um dispositivo. É possível desconectar aparelhos
        pela tela Dispositivos.
      </p>
      <h2>Planos e teste grátis de 7 dias</h2>
      <p>
        Há duas opções: R$ 19,90 por mês com renovação automática ou
        R$ 179,90 por ano, cobrados de uma vez, com renovação anual
        automática. O anual não é parcelado e equivale a R$ 14,99/mês,
        cerca de 25% de desconto em relação ao mensal. Os dois planos começam com 7
        dias grátis, depois R$ 19,90/mês ou R$ 179,90/ano. Cancele quando
        quiser, sem pagar nada no teste.
      </p>
      <p>
        Durante o teste, o acesso à biblioteca já está liberado e nenhum
        valor é cobrado. Se não cancelar até o fim dos 7 dias, a cobrança do
        plano escolhido começa automaticamente no meio de pagamento informado
        no checkout seguro do Stripe. Criar conta não gera cobrança: a compra
        só é realizada ao confirmar no checkout. Os dados de cartão não
        passam pelo FalaBrinca.
      </p>
      <h2>Direito de arrependimento em 7 dias</h2>
      <p>
        Conforme o art. 49 do Código de Defesa do Consumidor (Lei
        nº 8.078/1990), o responsável pode desistir da contratação em até 7
        (sete) dias corridos, contados da contratação ou do recebimento do
        acesso, sem precisar justificar. Nesse caso, o valor eventualmente
        pago é devolvido integralmente, no mesmo meio de pagamento utilizado
        na compra.
      </p>
      <p>
        Para exercer o arrependimento, cancele a assinatura em Minha conta →{" "}
        Gerenciar assinatura e cancelamento e, se já tiver havido alguma
        cobrança, solicite o reembolso pelo canal de atendimento informado
        acima, indicando o e-mail da conta. O pedido feito dentro do prazo de
        7 dias garante a devolução integral.
      </p>
      <h2>Cancelamento</h2>
      <p>
        A assinatura pode ser cancelada a qualquer momento em Minha conta →{" "}
        Gerenciar assinatura e cancelamento, sem multa. Ao cancelar a
        renovação, você mantém o acesso pelo período já pago. Cancelar
        durante os 7 dias de teste não gera nenhuma cobrança. O cancelamento
        não apaga a conta: para apagar os nomes cadastrados, use a opção na
        área da conta.
      </p>
      <h2>Reembolso</h2>
      <p>
        Fora do prazo de arrependimento, não há reembolso automático do
        período em curso. Se houver cobrança indevida, cobrança em duplicidade
        ou falha que impeça o uso do serviço, solicite a análise pelo canal
        de atendimento informado acima, indicando o e-mail da conta, a data e
        o valor da cobrança. Cada pedido é analisado individualmente e, se
        procedente, o valor é devolvido no mesmo meio de pagamento utilizado
        na compra. O prazo de estorno depende do banco ou da operadora do
        cartão e é informado no atendimento.
      </p>
      <h2>Disponibilidade e mudanças</h2>
      <p>
        O conteúdo da biblioteca pode ser atualizado pelo proprietário. O
        acesso às atividades exige conexão com a internet, para validar a
        assinatura a cada abertura. O progresso, as estrelas e as metas são
        sincronizados com a sua conta quando há conexão; sem conexão, ficam
        neste navegador até a próxima sincronização. Podemos alterar estes
        termos; a versão vigente estará sempre nesta página, com a data da
        última atualização.
      </p>
      <p>Última atualização: 6 de dezembro de 2026.</p>
      <Link className="back" href="/privacidade">
        Política de Privacidade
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

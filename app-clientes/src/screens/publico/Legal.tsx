import { useEffect, useState, type ReactNode } from 'react'
import { Cabecalho } from '../../ds/componentes'
import { EMAIL_SUPORTE } from '../../data/config'
import { empresaNuvem, modoNuvem } from '../../data/nuvem'
import { PLANOS, ehAppDaLoja } from '../../lib/assinatura'
import { voltar } from '../../lib/rotas'

/**
 * Política de Privacidade e Termos de Uso do Meu Liso.
 * A razão social e o CNPJ vêm do servidor (EMPRESA_RAZAO_SOCIAL e EMPRESA_CNPJ na VPS) e aparecem sozinhos
 * quando preenchidos. No app das lojas os Termos dizem que o app é grátis (sem plano, preço nem pagamento).
 * Vale uma revisão de um advogado antes de lançar nas lojas.
 */
const CONTATO = <a href={`mailto:${EMAIL_SUPORTE}`}>{EMAIL_SUPORTE}</a>
const ATUALIZADO = '31 de dezembro de 2026'

let empresaGuardada: string | null = null
/** "Império Progressivas (Razão Social, CNPJ 00.000.000/0000-00)" quando o servidor tem os dados. */
function useEmpresa() {
  const [empresa, setEmpresa] = useState(empresaGuardada ?? 'Império Progressivas')
  useEffect(() => {
    if (empresaGuardada || !modoNuvem()) return
    let vivo = true
    empresaNuvem().then(({ razaoSocial, cnpj }) => {
      if (!razaoSocial) return
      empresaGuardada = `Império Progressivas (${razaoSocial}${cnpj ? `, CNPJ ${cnpj}` : ''})`
      if (vivo) setEmpresa(empresaGuardada)
    }, () => undefined)
    return () => { vivo = false }
  }, [])
  return empresa
}
const precos = PLANOS.map((p) => `${p.nome} ${p.preco} ${p.periodo}`).join(' ou ')

function Documento({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <>
      <Cabecalho titulo={titulo} onVoltar={() => voltar('/')} />
      <article className="tela legal">
        <p className="fraco">Última atualização: {ATUALIZADO}</p>
        {children}
      </article>
    </>
  )
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="legal__secao">
      <h2>{titulo}</h2>
      {children}
    </section>
  )
}

export function Privacidade() {
  const EMPRESA = useEmpresa()
  const loja = ehAppDaLoja()
  return (
    <Documento titulo="Política de Privacidade">
      <p>O Meu Liso é um aplicativo de cuidado com o cabelo, by Império Progressivas. Esta política explica quais dados usamos, por quê e como você controla tudo isso, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>
      <Secao titulo="1. Quem é o controlador">
        <p>{EMPRESA}, Salvador, Bahia. Canal do encarregado de dados (DPO) e de qualquer pedido sobre privacidade: {CONTATO}.</p>
      </Secao>
      <Secao titulo="2. Dados que coletamos">
        <ul>
          <li><strong>Conta:</strong> nome, e-mail e senha (guardada só em forma cifrada, ninguém da equipe consegue ler), telefone e data de aniversário (opcionais).</li>
          {!loja && <li><strong>Se você entrar com Google ou Apple:</strong> recebemos deles só o seu nome, o seu e-mail (na Apple, pode ser um e-mail escondido que encaminha para o seu) e um código que identifica a sua conta. Não recebemos a sua senha nem acesso a nada mais da sua conta Google ou Apple.</li>}
          <li><strong>Perfil do cabelo:</strong> respostas do questionário inicial (tipo, comprimento, química, incômodos, rotina de lavagem e calor).</li>
          <li><strong>Uso do app:</strong> cronograma, diário do cabelo, fotos de evolução e testes da mecha que você registrar.</li>
          <li><strong>Pós-progressiva:</strong> a data da sua progressiva e os produtos que você tem em casa, para mandar as dicas certas.</li>
          <li><strong>Se você veio pela Império Progressivas:</strong> a unidade, o procedimento, a sua nota e o seu comentário sobre o atendimento e o resultado, e se você levou produtos. A equipe da Império vê essas respostas para melhorar o atendimento.</li>
          <li><strong>Assistente:</strong> as perguntas que você fizer e as respostas, guardadas por 90 dias para a equipe melhorar as respostas (a equipe vê sem o seu nome e e-mail).</li>
          <li><strong>Técnicos:</strong> o endereço de avisos do seu aparelho, se você ativar os lembretes no celular; relatos de erro do app (sem nome nem e-mail); e contagens de uso sem identificar você (por exemplo, quantas pessoas abriram o app no dia).</li>
        </ul>
      </Secao>
      <Secao titulo="3. Para que usamos">
        <ul>
          <li>Montar e ajustar seu cronograma capilar e suas recomendações.</li>
          <li>Mostrar sua evolução e enviar os lembretes que você escolheu (dia de cuidado, diário, foto da semana, leitura da semana e dicas, incluindo as do pós-progressiva), sem dado pessoal no texto do aviso.</li>
          <li>Manter sua conta segura e cumprir obrigações legais.</li>
          <li>Enviar novidades apenas se você aceitar (pode desligar a qualquer momento em Configurações).</li>
        </ul>
        <p>Não vendemos seus dados, não usamos para anúncios de outras empresas e não publicamos nada nas suas redes.</p>
      </Secao>
      <Secao titulo="4. Bases legais">
        <p>Execução do serviço que você contratou ao criar a conta; consentimento, que você dá na primeira tela do app, marcando cada opção, e pode retirar quando quiser (fotos, lembretes, assistente e marketing); legítimo interesse para segurança e melhoria do app; cumprimento de obrigação legal.</p>
      </Secao>
      <Secao titulo="5. Com quem compartilhamos">
        <p>Somente com fornecedores que operam o app em nosso nome, sob contrato e com segurança: o servidor onde ficam o app, o banco de dados e as fotos (Hostinger), o provedor de e-mail que envia o link para redefinir a senha{loja ? '' : '; a Kiwify, plataforma de pagamento, quando você assina (ela recebe o seu nome, e-mail e os dados do pagamento; o número do cartão nunca passa por nós); e, se você escolher entrar com eles, o Google e a Apple, que confirmam quem você é'}. Fotos ficam em armazenamento privado e só você acessa.</p>
        <p>Se você ativar os lembretes no celular, o aviso passa pelo serviço de notificações do seu aparelho (Google, Apple ou o do seu navegador), cifrado: esse serviço entrega o aviso, mas não consegue ler o conteúdo.</p>
        <p>Quando você usa a assistente, a sua pergunta e um resumo do seu perfil de cabelo (tipo, estado do fio, química, calor e lavagens, sem nome, e-mail, telefone ou fotos) são enviados à Anthropic, empresa que fornece a inteligência artificial que escreve a resposta. Isso só acontece depois que você permite, na primeira vez que abre a assistente, e você pode retirar a permissão em <strong>Perfil → Configurações e privacidade</strong>. A Anthropic fica nos Estados Unidos: essa transferência internacional se apoia no seu consentimento específico (art. 33 da LGPD), e o provedor não usa esses dados para treinar modelos. Respostas da assistente podem ser denunciadas no próprio app.</p>
      </Secao>
      <Secao titulo="6. Por quanto tempo guardamos">
        <p>Enquanto sua conta estiver ativa. Ao excluir a conta, apagamos na hora o perfil, as respostas, o diário, o cronograma, as fotos, as conversas com a assistente, os lembretes e os aparelhos cadastrados. Cópias de segurança do banco são substituídas em até 7 dias. Ficam só contagens de uso sem identificação e o que a lei exigir guardar.</p>
      </Secao>
      <Secao titulo="7. Seus direitos">
        <p>Você pode confirmar, acessar, corrigir, exportar, anonimizar ou excluir seus dados e revogar consentimentos. Em <strong>Perfil → Configurações e privacidade</strong> você baixa uma cópia dos seus dados, escolhe os lembretes, retira a permissão da assistente e exclui a conta direto pelo app. Sem o app, a exclusão pode ser pedida em <a href="/#/excluir-conta">meuliso.n8nimperio.tech/excluir-conta</a>. Para outros pedidos: {CONTATO}. Respondemos em até 15 dias.</p>
      </Secao>
      <Secao titulo="8. Armazenamento no aparelho">
        <p>Algumas preferências e registros (como o cronograma, o diário e os dados da sua conta) ficam também na memória do seu celular para o app funcionar rápido e sem internet. Ao sair da conta ou limpar os dados do navegador, essas cópias são apagadas do aparelho.</p>
      </Secao>
      <Secao titulo="9. Segurança">
        <p>Usamos conexão criptografada, senha guardada só de forma cifrada, controle de acesso por usuário no servidor e armazenamento privado para fotos. Nenhum sistema é 100% invulnerável; se houver incidente relevante, avisaremos você e a ANPD.</p>
      </Secao>
      <Secao titulo="10. Crianças e adolescentes">
        <p>O Meu Liso é destinado a maiores de 18 anos ou a adolescentes com autorização de um responsável.</p>
      </Secao>
      <Secao titulo="11. Mudanças nesta política">
        <p>Avisaremos no app quando houver mudanças importantes.</p>
      </Secao>
    </Documento>
  )
}

export function Termos() {
  const EMPRESA = useEmpresa()
  const loja = ehAppDaLoja()
  return (
    <Documento titulo="Termos de Uso">
      <p>Ao usar o Meu Liso, você concorda com estes termos. Leia com atenção.</p>
      <Secao titulo="1. O que é o Meu Liso">
        <p>Um aplicativo de cuidado com o cabelo para todos os tipos de fio: questionário de perfil, cronograma capilar com lembretes, diário, evolução por fotos, teste da mecha, dicas e uma assistente para dúvidas rápidas. Oferecido por {EMPRESA}.</p>
      </Secao>
      {loja ? (
        <Secao titulo="2. Preço">
          <p>O Meu Liso é <strong>grátis</strong> neste aplicativo. Não há compras dentro do app, nem plano, nem cobrança, e não pedimos cartão.</p>
        </Secao>
      ) : (
      <Secao titulo="2. Período grátis e assinatura">
        <ul>
          <li>Toda conta nova ganha <strong>30 dias grátis</strong> com tudo liberado, sem precisar de cartão.</li>
          <li>Clientes da Império Progressivas que criam a conta pelo link ou QR Code entregue na unidade ganham <strong>60 dias grátis</strong>, nas mesmas condições.</li>
          <li>Um dia antes de terminar, avisamos no app. Para continuar depois disso, é preciso assinar: {precos}. Os preços podem mudar, mas uma mudança nunca vale para o período que você já pagou.</li>
          <li>O pagamento é feito pela Kiwify. A assinatura renova sozinha no fim de cada período até você cancelar.</li>
          <li>Você pode cancelar quando quiser, sem multa: o acesso continua até o fim do período já pago.</li>
          <li>Se mudar de ideia, pode pedir o dinheiro de volta em até 7 dias depois da compra (art. 49 do Código de Defesa do Consumidor).</li>
          <li>Se você não assinar, a conta e os seus registros continuam guardados, e você pode assinar depois ou excluir a conta.</li>
        </ul>
      </Secao>
      )}
      <Secao titulo="3. Orientações, não tratamento">
        <p>As recomendações do app são orientações gerais de cuidado e não substituem avaliação de profissional habilitado ou de dermatologista. Em caso de queda intensa, feridas, coceira forte ou reação a produtos, procure um médico. Faça teste de mecha e de alergia antes de usar produtos novos.</p>
      </Secao>
      <Secao titulo="4. Sua conta">
        <p>Você é responsável pelas informações que cadastra e por manter sua senha e seu e-mail seguros. Não crie conta em nome de outra pessoa.</p>
      </Secao>
      <Secao titulo="5. Conteúdo que você envia">
        <p>Fotos e registros continuam sendo seus. Você nos autoriza a armazená-los e processá-los só para prestar o serviço. Não envie fotos de terceiros sem autorização.</p>
      </Secao>
      <Secao titulo="6. Uso adequado">
        <p>Não use o app para fins ilegais, não tente acessar dados de outras pessoas nem interferir no funcionamento do serviço.</p>
      </Secao>
      <Secao titulo="7. Disponibilidade e mudanças">
        <p>Podemos atualizar, incluir ou retirar funções, sempre avisando no app quando a mudança for importante.</p>
      </Secao>
      <Secao titulo="8. Encerramento">
        <p>Você pode excluir sua conta a qualquer momento em Configurações. Podemos suspender contas que violem estes termos.</p>
      </Secao>
      <Secao titulo="9. Responsabilidade">
        <p>Não nos responsabilizamos por resultados de produtos ou procedimentos feitos fora do app, nem por uso diferente das orientações.</p>
      </Secao>
      <Secao titulo="10. Lei e foro">
        <p>Estes termos seguem a lei brasileira. Foro do domicílio do consumidor, conforme o Código de Defesa do Consumidor.</p>
      </Secao>
      <Secao titulo="11. Contato">
        <p>{CONTATO}</p>
      </Secao>
    </Documento>
  )
}

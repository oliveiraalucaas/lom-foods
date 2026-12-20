import type { Metadata } from "next";
import Link from "next/link";
import Header from "../_components/header";

export const metadata: Metadata = { title: "Privacidade" };

const PrivacyPage = () => (
  <>
    <Header />
    <article className="mx-auto max-w-2xl space-y-6 px-5 py-6 text-sm leading-relaxed">
      <header className="space-y-1">
        <h1 className="text-lg font-semibold">Política de privacidade</h1>
        <p className="text-muted-foreground">
          O LOM Foods é um projeto de portfólio: não há entregas nem pagamentos
          reais. Mesmo assim, tratamos os dados como se fosse um serviço de
          verdade, seguindo a LGPD (Lei 13.709/2018).
        </p>
      </header>

      <section className="space-y-2">
        <h2 className="font-semibold">Quais dados guardamos</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Conta:</strong> nome, e-mail e foto que o Google nos envia
            quando você entra com ele.
          </li>
          <li>
            <strong>Uso do app:</strong> pedidos (itens, valores e status),
            restaurantes favoritos e avaliações.
          </li>
          <li>
            <strong>Sessão:</strong> um cookie de sessão (httpOnly), necessário
            para manter você conectado. Ele expira e é apagado automaticamente.
          </li>
          <li>
            <strong>Proteção contra abuso:</strong> para limitar tentativas,
            guardamos por até um dia um identificador derivado do seu IP ou da
            sua conta por HMAC, sem o IP em texto puro.
          </li>
          <li>
            <strong>Sacola:</strong> fica só no seu navegador (localStorage),
            não no servidor.
          </li>
        </ul>
        <p>
          Não usamos cookies de rastreamento, anúncios nem ferramentas de
          análise de terceiros.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Para que usamos</h2>
        <p>
          Só para o app funcionar: identificar você, registrar e acompanhar
          pedidos, mostrar seus favoritos e publicar suas avaliações. Nas
          avaliações públicas e no painel do restaurante aparece apenas o seu
          primeiro nome.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Com quem compartilhamos</h2>
        <p>
          Com ninguém para fins comerciais. Os dados ficam em provedores de
          infraestrutura: Vercel (hospedagem), Neon (banco de dados, em São
          Paulo) e Google (login).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Seus direitos</h2>
        <p>
          Em{" "}
          <Link href="/my-account" className="underline">
            Minha conta
          </Link>{" "}
          você pode, a qualquer momento:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>baixar seus dados</strong> em um arquivo JSON (acesso e
            portabilidade);
          </li>
          <li>
            <strong>excluir sua conta</strong>, o que apaga também seus pedidos,
            favoritos e avaliações (eliminação).
          </li>
        </ul>
        <p>
          As contas de demonstração são compartilhadas entre visitantes: não
          coloque dados pessoais nelas.
        </p>
      </section>
    </article>
  </>
);

export default PrivacyPage;

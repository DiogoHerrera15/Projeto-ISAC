-- Remove o modelo de comissão sobre as vendas.
-- O ISAC deixou de ficar com parte das vendas (questões jurídicas): quem vende recebe
-- 100% do valor e a plataforma passa a ser mantida por assinaturas mensais.
-- Pedidos antigos mantêm valor_total e subtotal; só os campos de divisão saem.

alter table pedidos drop constraint if exists pedidos_divisao;
alter table pedidos drop column if exists comissao_isac;
alter table pedidos drop column if exists valor_vendedores;

alter table pedido_itens drop constraint if exists pedido_item_divisao;
alter table pedido_itens drop column if exists percentual_comissao;
alter table pedido_itens drop column if exists valor_comissao;
alter table pedido_itens drop column if exists valor_vendedor;

drop table if exists configuracoes;

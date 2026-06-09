<!--
// Copyright © 2026 IMAN Engineering.
//
// Licensed under the Eclipse Public License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License. You may
// obtain a copy of the License at https://www.eclipse.org/legal/epl-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
//
// See the License for the specific language governing permissions and
// limitations under the License.
-->
<script lang="ts">
  import { createEventDispatcher } from 'svelte'
  import core, { type Class, getCurrentAccount, type Ref, type Role, SortingOrder } from '@hcengineering/core'
  import { createQuery, getClient } from '@hcengineering/presentation'
  import { getEmbeddedLabel } from '@hcengineering/platform'
  import { Button, EditBox, Label, Section, showPopup, TimeSince } from '@hcengineering/ui'
  import { Panel } from '@hcengineering/panel'
  import { employeeByAccountStore, PersonPresenter } from '@hcengineering/contact-resources'
  import { StyledTextBox } from '@hcengineering/text-editor-resources'
  import imanCore, { type ApprovalAction, type ITOpsSpace, type Ticket } from '@hcengineering/iman-core'

  import { canApproveStep, getStep, myRolesOnSpace } from '../eligibility'
  import PriorityPresenter from './PriorityPresenter.svelte'
  import StatusPresenter from './StatusPresenter.svelte'
  import RejectPopup from './RejectPopup.svelte'

  export let _id: Ref<Ticket>
  export let _class: Ref<Class<Ticket>> = imanCore.class.Ticket
  export let embedded = false

  const dispatch = createEventDispatcher()
  const client = getClient()
  const model = client.getModel()
  const me = getCurrentAccount().uuid

  const ticketQuery = createQuery()
  const spaceQuery = createQuery()
  const actionsQuery = createQuery()

  let ticket: Ticket | undefined
  let space: ITOpsSpace | undefined
  let actions: ApprovalAction[] = []
  let title = ''

  $: ticketQuery.query(
    _class,
    { _id },
    (r) => {
      ticket = r[0]
      if (ticket !== undefined) title = ticket.title
    },
    { limit: 1 }
  )
  $: if (ticket !== undefined) {
    spaceQuery.query(
      imanCore.class.ITOpsSpace,
      { _id: ticket.space as Ref<ITOpsSpace> },
      (r) => {
        space = r[0]
      },
      { limit: 1 }
    )
  }
  $: actionsQuery.query(
    imanCore.class.ApprovalAction,
    { ticket: _id },
    (r) => {
      actions = r
    },
    { sort: { decidedAt: SortingOrder.Ascending } }
  )

  $: step = ticket !== undefined ? getStep(ticket.currentStep) : undefined
  $: chain = step !== undefined ? model.findAllSync(imanCore.class.ApprovalChain, { _id: step.chain })[0] : undefined
  $: myRoles = space !== undefined ? myRolesOnSpace(space, me) : []
  $: canApprove = canApproveStep(step, me, myRoles)
  $: isRequester = ticket !== undefined && ticket.requester === me

  $: approverName = computeApproverName(step)
  function computeApproverName (stepDoc = step): string {
    if (stepDoc === undefined) return ''
    if (stepDoc.approverType === 'USER') return String(stepDoc.approverRef)
    const role = model.findAllSync(core.class.Role, { _id: stepDoc.approverRef as Ref<Role> })[0]
    return role?.name ?? String(stepDoc.approverRef)
  }

  async function saveTitle (): Promise<void> {
    if (ticket === undefined || title.trim().length === 0 || title === ticket.title) return
    await client.update(ticket, { title: title.trim() })
  }

  async function decide (decision: 'APPROVED' | 'REJECTED', comment?: string): Promise<void> {
    if (ticket === undefined || step === undefined) return
    await client.createDoc(imanCore.class.ApprovalAction, ticket.space, {
      ticket: ticket._id,
      step: step._id,
      approver: me,
      decision,
      comment,
      decidedAt: Date.now()
    })
  }

  function reject (): void {
    showPopup(RejectPopup, {}, 'top', (comment) => {
      if (comment != null && comment !== '') void decide('REJECTED', comment)
    })
  }
</script>

{#if ticket !== undefined}
  <Panel object={ticket} {embedded} isHeader={false} isAside={true} withoutActivity={false} on:close={() => dispatch('close')}>
    <svelte:fragment slot="title">
      <span class="fs-title mr-2">{ticket.key}</span>
    </svelte:fragment>

    <div class="flex-col flex-gap-4 mt-4">
      <EditBox bind:value={title} kind={'large-style'} disabled={!isRequester} on:blur={saveTitle} />

      <StyledTextBox readonly showButtons={false} content={ticket.description} />

      {#if ticket.status === 'IN_REVIEW' && step !== undefined}
        <Section label={getEmbeddedLabel('Approval')}>
          <svelte:fragment slot="header">
            <span class="antiSection-header__counter ml-2">
              {getEmbeddedLabel('Step')}
              {step.order + 1} / {chain?.steps.length ?? 1} · {approverName}
            </span>
          </svelte:fragment>
          <svelte:fragment slot="content">
            {#if canApprove}
              <div class="flex-row-center flex-gap-2 mt-2">
                <Button label={getEmbeddedLabel('Approve')} kind={'primary'} on:click={() => decide('APPROVED')} />
                <Button label={getEmbeddedLabel('Reject')} kind={'dangerous'} on:click={reject} />
              </div>
            {:else}
              <span class="content-color">{getEmbeddedLabel('Waiting on')} {approverName}</span>
            {/if}
          </svelte:fragment>
        </Section>
      {/if}

      {#if actions.length > 0}
        <Section label={getEmbeddedLabel('Audit trail')} spaceBeforeContent>
          <svelte:fragment slot="content">
            {#each actions as a (a._id)}
              <div class="flex-row-center flex-gap-2 py-1">
                <StatusPresenter value={{ ...ticket, status: a.decision }} />
                <PersonPresenter value={$employeeByAccountStore.get(a.approver) ?? null} avatarSize={'x-small'} />
                <span class="flex-grow overflow-label content-color">{a.comment ?? ''}</span>
                <TimeSince value={a.decidedAt} />
              </div>
            {/each}
          </svelte:fragment>
        </Section>
      {/if}
    </div>

    <svelte:fragment slot="custom-attributes">
      <div class="popupPanel-body__aside-grid">
        <span class="labelOnPanel"><Label label={getEmbeddedLabel('Status')} /></span>
        <StatusPresenter value={ticket} />

        <span class="labelOnPanel"><Label label={getEmbeddedLabel('Priority')} /></span>
        <PriorityPresenter value={ticket} />

        <span class="labelOnPanel"><Label label={getEmbeddedLabel('Type')} /></span>
        <span class="overflow-label">{ticket.type}</span>

        <span class="labelOnPanel"><Label label={getEmbeddedLabel('Requester')} /></span>
        <PersonPresenter value={$employeeByAccountStore.get(ticket.requester) ?? null} avatarSize={'card'} />

        <span class="labelOnPanel"><Label label={getEmbeddedLabel('Created')} /></span>
        <span><TimeSince value={ticket.createdOn ?? ticket.modifiedOn} /></span>
      </div>
    </svelte:fragment>
  </Panel>
{/if}

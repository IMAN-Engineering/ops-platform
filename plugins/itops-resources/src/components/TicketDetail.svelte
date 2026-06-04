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
  import { Button, Label, showPopup } from '@hcengineering/ui'
  import { Panel } from '@hcengineering/panel'
  import { StyledTextBox } from '@hcengineering/text-editor-resources'
  import imanCore, { type ApprovalAction, type ITOpsSpace, type Ticket } from '@hcengineering/iman-core'

  import { canApproveStep, getStep, myRolesOnSpace } from '../eligibility'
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

  $: ticketQuery.query(_class, { _id }, (r) => { ticket = r[0] }, { limit: 1 })
  $: if (ticket !== undefined) {
    spaceQuery.query(
      imanCore.class.ITOpsSpace,
      { _id: ticket.space as Ref<ITOpsSpace> },
      (r) => { space = r[0] },
      { limit: 1 }
    )
  }
  $: actionsQuery.query(
    imanCore.class.ApprovalAction,
    { ticket: _id },
    (r) => { actions = r },
    { sort: { decidedAt: SortingOrder.Ascending } }
  )

  $: step = ticket !== undefined ? getStep(ticket.currentStep) : undefined
  $: chain =
    step !== undefined ? model.findAllSync(imanCore.class.ApprovalChain, { _id: step.chain })[0] : undefined
  $: myRoles = space !== undefined ? myRolesOnSpace(space, me) : []
  $: canApprove = canApproveStep(step, me, myRoles)

  $: approverName = computeApproverName(step)
  function computeApproverName (stepDoc = step): string {
    if (stepDoc === undefined) return ''
    if (stepDoc.approverType === 'USER') return String(stepDoc.approverRef)
    const role = model.findAllSync(core.class.Role, { _id: stepDoc.approverRef as Ref<Role> })[0]
    return role?.name ?? String(stepDoc.approverRef)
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
      <span class="key">{ticket.key}</span>
      <span class="title">{ticket.title}</span>
    </svelte:fragment>

    <div class="content">
      <div class="props">
        <span class="chip">{ticket.status}</span>
        <span class="chip">{ticket.priority}</span>
        <span class="chip">{ticket.type}</span>
        <span class="chip muted">{ticket.requester}</span>
      </div>

      <div class="body">
        <StyledTextBox readonly showButtons={false} content={ticket.description} />
      </div>

      {#if ticket.status === 'IN_REVIEW' && step !== undefined}
        <div class="approval-panel">
          <div class="approval-head">
            <Label label={getEmbeddedLabel('Approval')} />
            <span class="muted">
              {getEmbeddedLabel('Step')}
              {step.order + 1} / {chain?.steps.length ?? 1} · {approverName}
            </span>
          </div>
          {#if canApprove}
            <div class="approval-actions">
              <Button
                label={getEmbeddedLabel('Approve')}
                kind={'primary'}
                on:click={() => decide('APPROVED')}
              />
              <Button label={getEmbeddedLabel('Reject')} kind={'dangerous'} on:click={reject} />
            </div>
          {:else}
            <span class="muted">Waiting on {approverName}</span>
          {/if}
        </div>
      {/if}

      <div class="audit">
        <div class="section-title"><Label label={getEmbeddedLabel('Audit trail')} /></div>
        {#each actions as a (a._id)}
          <div class="audit-row">
            <span class="chip">{a.decision}</span>
            <span class="muted">{a.approver}</span>
            <span class="grow">{a.comment ?? ''}</span>
            <span class="muted">{new Date(a.decidedAt).toLocaleString()}</span>
          </div>
        {/each}
      </div>
    </div>
  </Panel>
{/if}

<style lang="scss">
  .key {
    font-weight: 600;
    margin-right: 0.5rem;
  }
  .content {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
    padding: 1rem 2rem;
  }
  .props {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
  .chip {
    padding: 0.125rem 0.5rem;
    border-radius: 0.25rem;
    background: var(--theme-button-default);
    font-size: 0.8125rem;
  }
  .approval-panel {
    border: 1px solid var(--theme-divider-color);
    border-radius: 0.5rem;
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
  .approval-head {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
  .approval-actions {
    display: flex;
    gap: 0.5rem;
  }
  .section-title {
    font-weight: 600;
    margin-bottom: 0.5rem;
  }
  .audit-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.25rem 0;
  }
  .grow {
    flex-grow: 1;
  }
  .muted {
    color: var(--theme-darker-color);
    font-size: 0.8125rem;
  }
</style>

import { mount } from '@vue/test-utils';
import type { KoulutuksenOsaDto } from '@shared/api/eperusteet';
import { globalStubs } from '@shared/utils/__tests__/stubs';
import EpTelmaTavoitteet from './EpTelmaTavoitteet.vue';

function render(
  tavoitteet: NonNullable<KoulutuksenOsaDto['tavoitteet']> = [],
  tavoiteryhmat: NonNullable<KoulutuksenOsaDto['tavoiteryhmat']> = [],
) {
  return mount(EpTelmaTavoitteet, {
    props: { tavoitteet, tavoiteryhmat },
    global: {
      ...globalStubs,
      stubs: {
        ...globalStubs.stubs,
        VueDraggable: {
          name: 'VueDraggable',
          props: ['modelValue'],
          emits: ['update:modelValue'],
          template: '<div><slot /></div>',
        },
        EpInput: {
          props: ['modelValue'],
          emits: ['update:modelValue'],
          template: '<input :value="modelValue?.fi" @input="$emit(\'update:modelValue\', { ...modelValue, fi: $event.target.value })">',
        },
        EpButton: { template: '<button @click="$emit(\'click\')"><slot /></button>', emits: ['click'] },
      },
    },
  });
}

describe('TELMA objectives editor', () => {
  it('shows the heading below the list type selector only in simple mode', async () => {
    const wrapper = render();
    expect(wrapper.get('fieldset + h4').text()).toBe('opiskelija');

    await wrapper.get('input[value="valiotsikot"]').setValue();
    expect(wrapper.find('h4').exists()).toBe(false);

    await wrapper.get('input[value="yksinkertainen"]').setValue();
    expect(wrapper.get('fieldset + h4').text()).toBe('opiskelija');
  });

  it('adds ordinary objectives without requiring a subtitle and creates optional subtitles', async () => {
    const wrapper = render();
    expect(wrapper.find<HTMLInputElement>('input[value="yksinkertainen"]').element.checked).toBe(true);
    expect(wrapper.text()).not.toContain('lisaa-valiotsikko');
    await wrapper.findAll('button').find(button => button.text() === 'lisaa-tavoite')!.trigger('click');
    await wrapper.find('input[aria-label="tavoite-otsikko"]').setValue('Tavoite 1');
    expect(wrapper.find('.tavoite-merkki').exists()).toBe(false);
    await wrapper.find('input[value="valiotsikot"]').setValue();
    await wrapper.findAll('button').find(button => button.text() === 'lisaa-valiotsikko')!.trigger('click');
    await wrapper.find('input[aria-label="tavoitteen-valiotsikko"]').setValue('Otsikko');
    await wrapper.findAll('button').find(button => button.text() === 'lisaa-tavoite')!.trigger('click');
    await wrapper.findAll('input[aria-label="tavoite-otsikko"]')[1].setValue('Tavoite 2');
    expect(wrapper.findAll('.tavoite-merkki')).toHaveLength(2);
    expect(wrapper.find('.valiotsikko-rivi').text()).toContain('tavoitteen-valiotsikko');

    expect(wrapper.emitted('update')!.at(-1)).toEqual([
      [{ fi: 'Tavoite 1' }],
      [{ otsikko: { fi: 'Otsikko' }, tavoitteet: [{ fi: 'Tavoite 2' }] }],
    ]);
    expect(wrapper.find('input[value="yksinkertainen"]').attributes('disabled')).toBeDefined();
  });

  it('reorders subtitles between objectives and removes a subtitle without deleting objectives', async () => {
    const wrapper = render(
      [{ fi: 'Alku' }],
      [
        { id: 10, otsikko: { fi: 'A' }, tavoitteet: [{ fi: 'Yksi' }] },
        { id: 20, otsikko: { fi: 'B' }, tavoitteet: [{ fi: 'Kaksi' }] },
      ],
    );
    expect(wrapper.find<HTMLInputElement>('input[value="valiotsikot"]').element.checked).toBe(true);
    expect(wrapper.find('h4').exists()).toBe(false);
    expect(wrapper.find('input[value="yksinkertainen"]').attributes('disabled')).toBeDefined();
    const draggable = wrapper.findComponent({ name: 'VueDraggable' });
    const rows = draggable.props('modelValue');
    await draggable.vm.$emit('update:modelValue', [rows[0], rows[1], rows[3], rows[2], rows[4]]);
    expect(wrapper.emitted('update')!.at(-1)).toEqual([
      [{ fi: 'Alku' }],
      [
        { id: 10, otsikko: { fi: 'A' }, tavoitteet: [] },
        { id: 20, otsikko: { fi: 'B' }, tavoitteet: [{ fi: 'Yksi' }, { fi: 'Kaksi' }] },
      ],
    ]);

    await wrapper.findAll('button[aria-label="poista-valiotsikko"]')[1].trigger('click');
    expect(wrapper.emitted('update')!.at(-1)).toEqual([
      [{ fi: 'Alku' }],
      [{ id: 10, otsikko: { fi: 'A' }, tavoitteet: [{ fi: 'Yksi' }, { fi: 'Kaksi' }] }],
    ]);
    await wrapper.find('button[aria-label="poista-valiotsikko"]').trigger('click');
    expect(wrapper.emitted('update')!.at(-1)).toEqual([
      [{ fi: 'Alku' }, { fi: 'Yksi' }, { fi: 'Kaksi' }],
      [],
    ]);
    expect(wrapper.find('input[value="yksinkertainen"]').attributes('disabled')).toBeUndefined();
    await wrapper.find('input[value="yksinkertainen"]').setValue();
    expect(wrapper.text()).not.toContain('lisaa-valiotsikko');
    expect(wrapper.findAll('input[aria-label="tavoite-otsikko"]')).toHaveLength(3);
  });
});

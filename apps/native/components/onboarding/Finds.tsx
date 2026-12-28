import type { ReactNode } from 'react';
import { useRouter, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useBills, useHouse, useInsurancePolicies, useVehicles } from '@meals_client/core';
import { BillIcon } from '../bills/BillIcon';
import { CarPicture } from '../cars/CarPicture';
import { Mark } from '../hestia/Row';
import { HousePicture } from '../house/HousePicture';
import { PolicyIcon } from '../insurance/PolicyIcon';
import { hestia } from '../../theme/hestia';

/** What Hestia found for this home: the drawings of the house and the cars, and who the household pays. */
export function useFinds() {
  const { data: house } = useHouse();
  const cars = (useVehicles().data ?? []).filter((car) => !car.soldOn);
  const policies = (useInsurancePolicies().data ?? []).filter((policy) => policy.state.state !== 'ENDED');
  const bills = useBills().data ?? [];
  return { house, cars, policies, bills };
}

export type Finds = ReturnType<typeof useFinds>;

/** "2 cars, 4 policies and 6 bills." Null when there is nothing to count yet. */
export function inWords({ cars, policies, bills }: Finds): string | null {
  const counts = [
    counted(cars.length, 'car', 'cars'),
    counted(policies.length, 'policy', 'policies'),
    counted(bills.length, 'bill', 'bills'),
  ].filter((count) => count !== null);
  if (counts.length === 0) return null;
  const last = counts.pop();
  return `${counts.length > 0 ? `${counts.join(', ')} and ` : ''}${last}.`;
}

const counted = (count: number, one: string, many: string) => (count === 0 ? null : `${count} ${count === 1 ? one : many}`);

/** The member's own things, with no words: each one opens, to check it. */
export function FindsPicture({ finds: { house, cars, policies, bills } }: { finds: Finds }) {
  return (
    <View style={styles.finds}>
      {house?.pictureMadeAt ? (
        <Find label="Your house" href="/house">
          <HousePicture house={house} width={220} />
        </Find>
      ) : null}
      <View style={styles.cars}>
        {cars.map((car) => (
          <Find key={car.id} label={car.name} href={{ pathname: '/cars/[id]', params: { id: car.id } }}>
            <CarPicture vehicle={car} width={132} />
          </Find>
        ))}
      </View>
      <View style={styles.marks}>
        {policies.map((policy) => (
          <Find key={policy.id} label={policy.name} href={{ pathname: '/insurance/[id]', params: { id: policy.id } }}>
            <Mark logo={policy.provider} icon={<PolicyIcon kind={policy.kind} />} />
          </Find>
        ))}
        {bills.map((bill) => (
          <Find key={bill.id} label={bill.name} href={{ pathname: '/bills/[id]', params: { id: bill.id } }}>
            <Mark logo={bill.provider} icon={<BillIcon kind={bill.kind} />} />
          </Find>
        ))}
      </View>
    </View>
  );
}

function Find({ label, href, children }: { label: string; href: Href; children: ReactNode }) {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={() => router.push(href)}
      style={({ pressed }) => pressed && styles.pressed}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  finds: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: hestia.spacing.xl },
  cars: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: hestia.spacing.lg },
  marks: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  pressed: { opacity: 0.7 },
});

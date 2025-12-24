import React, { createContext, useContext, useEffect, useState } from 'react';
import { HttpTypes } from '@medusajs/types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from '@api/client';

const REGION_KEY = 'region_id';

type RegionContextType = {
  region?: HttpTypes.StoreRegion;
  setRegion: React.Dispatch<
    React.SetStateAction<HttpTypes.StoreRegion | undefined>
  >;
};

const RegionContext = createContext<RegionContextType | null>(null);

type RegionProviderProps = {
  children: React.ReactNode;
};

export const RegionProvider = ({ children }: RegionProviderProps) => {
  const [region, setRegion] = useState<HttpTypes.StoreRegion>();

  useEffect(() => {
    if (region?.id) {
      console.log('[RegionContext] Saving region ID to storage:', region.id);
      // set its ID in the local storage in
      // case it changed
      AsyncStorage.setItem(REGION_KEY, region.id);
      return;
    }

    AsyncStorage.getItem(REGION_KEY).then(regionId => {
      console.log('[RegionContext] Retrieved region ID from storage:', regionId);
      if (!regionId) {
        console.log('[RegionContext] No region ID in storage, fetching list...');
        // retrieve regions and select the first one
        apiClient.store.region.list().then(data => {
          console.log('[RegionContext] Fetched regions:', data.regions.length);
          const regions = data.regions;
          if (regions.length > 0) {
             console.log('[RegionContext] Setting default region:', regions[0].id);
             setRegion(regions[0]);
          } else {
             console.warn('[RegionContext] No regions found from API!');
          }
        }).catch(err => console.error('[RegionContext] Error fetching regions:', err));
      } else {
        // retrieve selected region
        console.log('[RegionContext] Fetching specific region:', regionId);
        apiClient.store.region
          .retrieve(regionId)
          .then(({ region: dataRegion }) => {
            console.log('[RegionContext] Successfully retrieved region:', dataRegion.id);
            setRegion(dataRegion);
          })
          .catch(err => console.error('[RegionContext] Error retrieving region:', err));
      }
    });
  }, [region?.id]);

  return (
    <RegionContext.Provider
      value={{
        region,
        setRegion,
      }}
    >
      {children}
    </RegionContext.Provider>
  );
};

export const useRegion = () => {
  const context = useContext(RegionContext);

  if (!context) {
    throw new Error('useRegion must be used within a RegionProvider');
  }

  return context;
};

export const useCountries = () => {
  const { region } = useRegion();
  return region?.countries;
};

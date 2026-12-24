import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
/**
 * 
    <Stack
      screenOptions={{
        headerTitle: 'MacroZone',
        headerStyle: {backgroundColor: colors.header},
        headerTintColor: '#fff',
      }}>
        <Stack.Screen name="index" options = {{headerShown:false, title:"Home"}} />
        <Stack.Screen name="meals" options={{title: 'Meals'}} />
        <Stack.Screen name="add-meal" options={{title:'Add Meal'}} />
      
    </Stack>

 */
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name='(tabs)' />
    </Stack>


  );
}  
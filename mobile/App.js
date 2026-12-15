            <View style={{flexDirection:'row',gap:10}}>
            <TouchableOpacity onPress={()=>setMePage('coinSeller')} style={{flexDirection:'row',alignItems:'center',paddingVertical:12,borderTopWidth:1,borderTopColor:'#F0F1F3',marginTop:12}}><Text style={{fontSize:14,color:'#202226',flex:1}}>Coin Seller Panel</Text><Text style={{fontSize:20,color:'#C7CBD0'}}>›</Text></TouchableOpacity>
              {['VIP','SVIP'].map((v,i)=><TouchableOpacity key={v} onPress={()=>openMeDestination(v)} style={{flex:1,height:67,borderRadius:10,backgroundColor:i===0?'#FFF0BD':'#F9D7C5',flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:14}}><Text style={{fontSize:16,fontWeight:'900',color:'#79501D'}}>{v}</Text><Text style={{fontSize:30}}>{i===0?'👑':'🏆'}</Text></TouchableOpacity>)}
            </View>
          </View>
          <View style={{marginHorizontal:16,backgroundColor:'#FFFFFF',borderRadius:14,paddingHorizontal:8,paddingVertical:14,marginBottom:12}}>
            <View style={{flexDirection:'row',flexWrap:'wrap'}}>
              {[
                ['⭐','Achievement','#FFF1D9'],['👑','Influence','#F1EEFF'],['🏆','Game Level','#FFE9E2'],['💚','Level','#E4FFF0'],
                ['🎭','Mystery','#F4E9FF'],['🛍️','Props store','#E1FFF7'],['🛡️','Special ID','#E4F7FF'],['🎖️','Title','#FFE9FB']
              ].map(([ic,label,bg])=><TouchableOpacity key={label} onPress={()=>openMeDestination(label)} style={{width:'25%',alignItems:'center',paddingVertical:9}}>
                <View style={{width:50,height:50,borderRadius:17,backgroundColor:bg,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:26}}>{ic}</Text></View>
                <Text style={{fontSize:12,fontWeight:'700',color:'#25272B',marginTop:7}}>{label}</Text>
              </TouchableOpacity>)}
            </View>
          </View>
          <View style={{marginHorizontal:16,backgroundColor:'#FFFFFF',borderRadius:14,overflow:'hidden'}}>
            {row('♡','CP space','',()=>openMeDestination('CP space'))}
            {row('♧','Family','',()=>openMeDestination('Family'))}
            {row('♙','Gift received','',()=>openMeDestination('Gift received'))}
            {row('♧','Invite friends','',()=>openMeDestination('Invite friends'))}
            {row('?','Help and feedback','',()=>openMeDestination('Help and feedback'))}
            {row('▤','Ticket Center','View all tickets',()=>openMeDestination('Ticket Center'))}
            {row('⚙','Setting','',()=>setMePage('settings'))}
          </View>
        </ScrollView>
      </View>
    );
  }

  // =========================================
  // PROFILE COMPLETION SCREEN
  // =========================================

  function renderProfileSetup() {
    return (
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 35 }}
      >

        <Heading>Complete Your Profile</Heading>

        <Text style={{ color: C.muted, marginBottom: 15 }}>
          Complete your details before entering TALKZY.
        </Text>

        <TouchableOpacity
          onPress={chooseAvatar}
          style={{ alignItems: 'center', marginVertical: 15 }}
        >
          {avatarUri ? (
            <Image
              source={{ uri: avatarUri }}
              style={{
                width: 105,
                height: 105,
                borderRadius: 55
              }}
            />
          ) : (
            <View
              style={{
                width: 105,
                height: 105,
                borderRadius: 55,
                backgroundColor: C.panel2,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: C.accent
              }}
            >
              <Text style={{ fontSize: 36 }}>📷</Text>
            </View>
          )}

          <Text
            style={{
              color: C.accent,
              marginTop: 10,
              fontWeight: '800'
            }}
          >
            Add Profile Picture
          </Text>
        </TouchableOpacity>

        <Field
          label="Display Name"
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Enter your name"
        />

        <SectionTitle>Gender</SectionTitle>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {['Male', 'Female', 'Other', 'Prefer not to say'].map(item => (
            <Chip
              key={item}
              title={item}
              active={gender === item}
              onPress={() => setGender(item)}
            />
          ))}
        </View>

        <Text style={{ color: C.text, fontSize: 13, fontWeight: '800', marginTop: 15, marginBottom: 7 }}>Date of Birth</Text>
        <Pressable
          onPress={() => {
            const existing = dateOfBirth ? new Date(dateOfBirth + 'T00:00:00') : new Date();
            setDobCalendarMonth(Number.isNaN(existing.getTime()) ? new Date(new Date().getFullYear(), new Date().getMonth(), 1) : new Date(existing.getFullYear(), existing.getMonth(), 1));
            setShowDobCalendar(true);
          }}
          style={{ backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line, borderRadius: 11, paddingHorizontal: 14, paddingVertical: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Text style={{ color: dateOfBirth ? C.text : C.muted, fontSize: 14 }}>
            {dateOfBirth ? new Date(dateOfBirth + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : 'Select your date of birth'}
          </Text>
          <Text style={{ color: C.accent, fontSize: 19 }}>▦</Text>
        </Pressable>
        <Modal visible={showDobCalendar} transparent animationType="slide" onRequestClose={() => setShowDobCalendar(false)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.68)', justifyContent: 'flex-end' }}>
            <View style={{ backgroundColor: C.panel, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, paddingBottom: 28 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
                <Text style={{ color: C.text, fontSize: 18, fontWeight: '900' }}>Date of Birth</Text>
                <Pressable onPress={() => setShowDobCalendar(false)}><Text style={{ color: C.accent, fontWeight: '900' }}>CLOSE</Text></Pressable>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <Pressable onPress={() => setDobCalendarMonth(m => new Date(m.getFullYear(), m.getMonth() - 1, 1))} style={{ padding: 10 }}><Text style={{ color: C.accent, fontSize: 23, fontWeight: '900' }}>‹</Text></Pressable>
                <Text style={{ color: C.text, fontSize: 16, fontWeight: '900' }}>{dobCalendarMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Text>
                <Pressable
                  disabled={dobCalendarMonth.getFullYear() === new Date().getFullYear() && dobCalendarMonth.getMonth() === new Date().getMonth()}
                  onPress={() => setDobCalendarMonth(m => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
                  style={{ padding: 10, opacity: dobCalendarMonth.getFullYear() === new Date().getFullYear() && dobCalendarMonth.getMonth() === new Date().getMonth() ? 0.25 : 1 }}
                ><Text style={{ color: C.accent, fontSize: 23, fontWeight: '900' }}>›</Text></Pressable>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginBottom: 8 }}>
                {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day => <Text key={day} style={{ width: '13%', textAlign: 'center', color: C.muted, fontSize: 11, fontWeight: '800' }}>{day}</Text>)}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {Array.from({ length: new Date(dobCalendarMonth.getFullYear(), dobCalendarMonth.getMonth(), 1).getDay() }, (_, i) => <View key={'blank-' + i} style={{ width: '14.2857%', height: 43 }} />)}
                {Array.from({ length: new Date(dobCalendarMonth.getFullYear(), dobCalendarMonth.getMonth() + 1, 0).getDate() }, (_, i) => {
                  const day = i + 1;
                  const date = new Date(dobCalendarMonth.getFullYear(), dobCalendarMonth.getMonth(), day);
                  const value = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
                  const today = new Date(); today.setHours(0,0,0,0);
                  const disabled = date > today;
                  const selected = value === dateOfBirth;
                  return <Pressable key={value} disabled={disabled} onPress={() => { setDateOfBirth(value); setShowDobCalendar(false); }} style={{ width: '14.2857%', height: 43, alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ width: 35, height: 35, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? C.accent : 'transparent', borderWidth: !selected && value === (today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0')) ? 1 : 0, borderColor: C.accent }}>
                      <Text style={{ color: disabled ? C.muted : selected ? '#FFFFFF' : C.text, fontWeight: selected ? '900' : '600', opacity: disabled ? 0.35 : 1 }}>{day}</Text>
                    </View>
                  </Pressable>;
                })}
              </View>
              <Text style={{ color: C.muted, fontSize: 11, textAlign: 'center', marginTop: 12 }}>Future dates are unavailable.</Text>
            </View>
          </View>
        </Modal>

        <Field
          label="Country"
          value={country}
          onChangeText={setCountry}
          placeholder="Enter your country"
        />
            <Field
  label="Language"
  value={language}
  onChangeText={setLanguage}
  placeholder="Select your language"
/>

<Field
  label="Bio"
  value={bio}
  onChangeText={setBio}
  placeholder="Tell us about yourself"
/>

        <Button
          title={saving ? 'Saving Profile...' : 'Complete Profile'}
          onPress={completeProfile}
          disabled={saving}
        />
      </ScrollView>
    );
  }

  // =========================================
  // LOGIN / SIGNUP SCREEN
  // =========================================

  function renderAuth() {
    return (
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1, justifyContent: 'center',
          paddingTop: 22, paddingBottom: 42
        }}
      >
        <Brand />
        <View style={{ flexDirection: 'row', alignItems: 'center',
          justifyContent: 'center', marginBottom: 14 }}>
          <View style={{ width: 25, height: 1, backgroundColor: C.teal, opacity: 0.7 }} />
          <Text style={{ color: C.teal, fontSize: 9, fontWeight: '900',
            letterSpacing: 2, marginHorizontal: 10 }}>A WORLD OF VOICES</Text>
          <View style={{ width: 25, height: 1, backgroundColor: C.teal, opacity: 0.7 }} />
        </View>
        <Card style={{ padding: 20, backgroundColor: '#10172D',
          borderColor: '#35416A', borderRadius: 25 }}>
          <View style={{ width: 42, height: 4, borderRadius: 3,
            backgroundColor: C.teal, marginBottom: 17 }} />
          <Heading>
            {authMode === 'login'
              ? 'Welcome Back!'
              : 'Create Account'}
          </Heading>

          <Text style={{ color: C.muted, marginBottom: 10, lineHeight: 20, fontSize: 13 }}>
            {authMode === 'login'
              ? 'Your conversations, communities and favourite rooms are waiting.'
              : 'Find your people, join the conversation and make every moment count.'}
          </Text>

          <Field
            label="Email Address"
            value={email}
            onChangeText={setEmail}
            placeholder="Enter your email"
            keyboardType="email-address"
          />

          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            secureTextEntry
          />

          {authMode === 'signup' && (
            <Field
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Confirm your password"
              secureTextEntry
            />
          )}

          <Button
            title={
              saving
                ? 'Please wait...'
                : authMode === 'login'
                ? 'Login'
                : 'Create Account'
            }
            onPress={
              authMode === 'login'
                ? signIn
                : signUp
            }
            disabled={saving}
          />

          <Button
            title="Continue with Google"
            secondary
            onPress={signInWithGoogle}
            disabled={saving}
          />

          <View style={{ marginTop: 20, alignItems: 'center' }}>
            <TouchableOpacity
              onPress={() => {
                setAuthMode(
                  authMode === 'login' ? 'signup' : 'login'
                );

                setPassword('');
                setConfirmPassword('');
              }}
            >
              <Text style={{ color: C.accent, fontWeight: '800' }}>
                {authMode === 'login'
                  ? "Don't have an account? Sign Up"
                  : 'Already have an account? Login'}
              </Text>
            </TouchableOpacity>
          </View>
        </Card>
      </ScrollView>
    );
  }

  // =========================================
  // BOTTOM NAVIGATION
  // =========================================

  function renderBottomNavigation() {
    const tabs=[{name:'Room',icon:'🏠'},{name:'Games',icon:'🎮'},{name:'Moment',icon:'🧭'},{name:'Message',icon:'💬'},{name:'Me',icon:'👤'}];
    return <View style={{flexDirection:'row',backgroundColor:'#FFFFFF',paddingTop:4,paddingBottom:Platform.OS==='android'?7:5,paddingHorizontal:7,borderTopWidth:1,borderTopColor:'#F0F1F2'}}>
      {tabs.map(tab=>{const active=activeTab===tab.name;return <TouchableOpacity key={tab.name} onPress={()=>setActiveTab(tab.name)} style={{flex:1,alignItems:'center',justifyContent:'center',paddingVertical:3,marginHorizontal:4}}>
        <View style={{width:34,height:29,borderRadius:16,alignItems:'center',justifyContent:'center',backgroundColor:active?'#D9F8ED':'transparent'}}><Text style={{fontSize:19,opacity:active?1:0.62}}>{tab.icon}</Text></View>
        <Text style={{color:active?'#20252B':'#A3AAB1',fontWeight:active?'900':'600',fontSize:10,marginTop:2}}>{tab.name}</Text>
      </TouchableOpacity>;})}
    </View>;
  }



  // =========================================
  // MAIN HEADER
  // =========================================

  function renderMainHeader() {
    // The top-right profile shortcut is intentionally removed.
    return null;
  }

  // =========================================
  // MAIN SCREEN CONTENT
  // =========================================

  
function renderMySubscription() {
  const hostRoom = selectedRoom?.owner_id === session?.user?.id ? selectedRoom : myRooms.find(room => room.owner_id === session?.user?.id && room.status === 'active');
  const renderActivityCard = activity => (
    <View key={activity.id} style={{ backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, borderRadius: 15, overflow: 'hidden', marginBottom: 14 }}>
      {activity.poster_url ? <Image source={{ uri: activity.poster_url }} style={{ width: '100%', height: 145 }} resizeMode="cover" /> : null}
      <View style={{ padding: 13 }}>
        <Text style={{ color: C.text, fontSize: 16, fontWeight: '900' }}>{activity.title}</Text>
        <Text style={{ color: C.muted, fontSize: 12, marginTop: 5 }}>{activity.hosting_room?.room_name || 'TALKZY Room'}</Text>
        <Text style={{ color: C.muted, fontSize: 11, marginTop: 6 }}>{activity.starts_at ? new Date(activity.starts_at).toLocaleString() : 'Schedule pending'}</Text>
        {!!activity.welcome_message && <Text style={{ color: C.text, fontSize: 13, marginTop: 9 }}>{activity.welcome_message}</Text>}
        {!!activity.description && <Text style={{ color: C.muted, fontSize: 12, marginTop: 5 }}>{activity.description}</Text>}
        {showActivityDiscover ? <Pressable onPress={() => subscribeToCommunityActivity(activity, !activity.is_subscribed)} style={{ backgroundColor: activity.is_subscribed ? C.panel2 : C.accent, padding: 11, borderRadius: 10, alignItems: 'center', marginTop: 12 }}>
          <Text style={{ color: C.text, fontWeight: '900' }}>{activity.is_subscribed ? 'Subscribed ✓' : 'Subscribe'}</Text>
        </Pressable> : subscriptionTab === 'My Subscription' ? <Pressable onPress={() => subscribeToCommunityActivity(activity, false)} style={{ backgroundColor: C.panel2, padding: 10, borderRadius: 10, alignItems: 'center', marginTop: 12 }}>
          <Text style={{ color: C.text, fontWeight: '800' }}>Unsubscribe</Text>
        </Pressable> : null}
      </View>
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#263D5C' }}>
      <StatusBar barStyle="light-content" backgroundColor="#263D5C" />
      <View style={{ flex: 1, padding: 16, backgroundColor: '#263D5C' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <Pressable onPress={() => { setShowMySubscription(false); setShowActivityDiscover(false); }} style={{ padding: 5 }}><Text style={{ color: C.primary, fontSize: 25, fontWeight: '900' }}>←</Text></Pressable>
        <Text style={{ color: C.text, fontSize: 20, fontWeight: '900' }}>{showActivityDiscover ? 'Subscribe Activity' : 'Activities'}</Text>
        <Pressable onPress={() => {
          if (!hostRoom) return Alert.alert('Room required', 'Only your own room can host an activity.');
          setActivitySelectedRoom(hostRoom); setActivityPoster(null); setActivityPosterTemplate(null);
          setActivityTitle(''); setActivityWelcomeMessage(''); setActivityDescription(''); setActivityGuestTalkzyIds('');
          setActivityDate(''); setActivityStartTime(''); setActivityDuration('2');
          setShowPosterOptions(false); setShowPosterTemplates(false); setShowPosterEditor(false); setShowCreateRoomActivity(true);
        }} style={{ padding: 5 }}><Text style={{ color: C.primary, fontSize: 29, fontWeight: '900' }}>＋</Text></Pressable>
      </View>
      {!showActivityDiscover && <View style={{ flexDirection: 'row', marginBottom: 16 }}>
        {['My Subscription', 'My Post'].map(tab => <Pressable key={tab} onPress={() => {
          setSubscriptionTab(tab); loadCommunityActivities(tab === 'My Post' ? 'posts' : 'subscriptions');
        }} style={{ flex: 1, paddingVertical: 13, borderRadius: 11, alignItems: 'center', marginHorizontal: 4, backgroundColor: subscriptionTab === tab ? C.accent : C.panel2, borderWidth: 1, borderColor: subscriptionTab === tab ? C.accent : C.line }}>
          <Text style={{ color: C.text, fontWeight: '900', fontSize: 13 }}>{tab}</Text>
        </Pressable>)}
      </View>}
      {showActivityDiscover && <Pressable onPress={() => { setShowActivityDiscover(false); loadCommunityActivities('subscriptions'); }} style={{ alignSelf: 'flex-start', paddingVertical: 8, marginBottom: 8 }}>
        <Text style={{ color: C.primary, fontWeight: '800' }}>← Back to My Subscription</Text>
      </Pressable>}
      {loadingCommunityActivities ? <ActivityIndicator color={C.accent} style={{ marginTop: 28 }} /> : communityActivities.length ? communityActivities.map(renderActivityCard) :
        <View style={{ alignItems: 'center', padding: 28, marginTop: 18 }}>
          <Text style={{ fontSize: 38 }}>{subscriptionTab === 'My Post' ? '📝' : '🎉'}</Text>
          <Text style={{ color: C.text, fontWeight: '900', fontSize: 16, marginTop: 10 }}>{showActivityDiscover ? 'No live activities right now' : subscriptionTab === 'My Post' ? 'No activities posted yet' : 'No subscriptions yet'}</Text>
          <Text style={{ color: C.muted, fontSize: 12, textAlign: 'center', marginTop: 6 }}>{showActivityDiscover ? 'Live community activities will appear here.' : subscriptionTab === 'My Post' ? 'Tap + to create an activity for your room.' : 'Subscribe to live community activities to see them here.'}</Text>
        </View>}
      </View>
    </SafeAreaView>
  );
}

function renderPosterOptions() {
  return (
    <View style={{ flex: 1, padding: 16 }}>

      {/* HEADER */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 25
      }}>

        <Pressable
          onPress={() => setShowPosterOptions(false)}
          style={{
            position: 'absolute',
            left: 0,
            padding: 5
          }}
        >
          <Text style={{
            color: C.primary,
            fontSize: 25,
            fontWeight: '900'
          }}>
            ←
          </Text>
        </Pressable>

        <Text style={{
          color: C.text,
          fontSize: 20,
          fontWeight: '900'
        }}>
          Choose Activity Poster
        </Text>

      </View>

      {/* APP PROVIDED POSTERS */}
      <Pressable
        onPress={() => setShowPosterTemplates(true)}
        style={{
          backgroundColor: C.card,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 16,
          padding: 22,
          marginBottom: 18
        }}
      >
        <Text style={{ fontSize: 38 }}>🎉</Text>

        <Text style={{
          color: C.text,
          fontSize: 17,
          fontWeight: '900',
          marginTop: 12
        }}>
          App Provided Posters
        </Text>

        <Text style={{
          color: C.muted,
          fontSize: 13,
          marginTop: 6
        }}>
          Choose from TALKZY's ready-made party poster collection.
        </Text>

        <Text style={{
          color: C.primary,
          fontWeight: '900',
          marginTop: 12
        }}>
          Browse Posters →
        </Text>
      </Pressable>

      {/* CUSTOMIZE POSTER */}
      <Pressable
        onPress={() => {
          setShowPosterOptions(false);
          setShowPosterEditor(true);
        }}
        style={{
          backgroundColor: C.card,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 16,
          padding: 22
        }}
      >
        <Text style={{ fontSize: 38 }}>🎨</Text>

        <Text style={{
          color: C.text,
          fontSize: 17,
          fontWeight: '900',
          marginTop: 12
        }}>
          Upload My Own Poster
        </Text>

        <Text style={{
          color: C.muted,
          fontSize: 13,
          marginTop: 6
        }}>
          Upload a poster from your mobile gallery for this party only. Upload it again if you want to use it for another party.
        </Text>

        <Text style={{
          color: C.primary,
          fontWeight: '900',
          marginTop: 12
        }}>
          Choose from Gallery →
        </Text>
      </Pressable>

    </View>
  );
                     }

function renderPosterEditor() {
  return (
    <View style={{ flex: 1, padding: 16 }}>

      {/* HEADER */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 25
      }}>

        <Pressable
          onPress={() => {
            setShowPosterEditor(false);
            setShowPosterOptions(true);
          }}
          style={{
            position: 'absolute',
            left: 0,
            padding: 5
          }}
        >
          <Text style={{
            color: C.primary,
            fontSize: 25,
            fontWeight: '900'
          }}>
            ←
          </Text>
        </Pressable>

        <Text style={{
          color: C.text,
          fontSize: 20,
          fontWeight: '900'
        }}>
          Upload My Own Poster
        </Text>

      </View>

      {/* POSTER PREVIEW */}
      <Pressable
        onPress={chooseActivityPoster}
        style={{
          height: 200,
          backgroundColor: C.card,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 16,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        {activityPoster ? (
          <Image
            source={{ uri: activityPoster }}
            style={{
              width: '100%',
              height: '100%'
            }}
            resizeMode="contain"
          />
        ) : (
          <>
            <Text style={{ fontSize: 45 }}>🖼️</Text>

            <Text style={{
              color: C.primary,
              fontWeight: '900',
              marginTop: 12
            }}>
              Choose Poster from Gallery
            </Text>

            <Text style={{
              color: C.muted,
              fontSize: 12,
              marginTop: 6
            }}>
              Select an image from your phone
            </Text>
          </>
        )}
      </Pressable>

      {/* CHOOSE AGAIN */}
      {activityPoster && (
        <Pressable
          onPress={chooseActivityPoster}
          style={{
            padding: 14,
            alignItems: 'center',
            marginTop: 12
          }}
        >
          <Text style={{
            color: C.primary,
            fontWeight: '900'
          }}>
            Choose Another Poster
          </Text>
        </Pressable>
      )}

      {/* USE POSTER */}
      <Pressable
        onPress={() => {
          if (!activityPoster) {
            Alert.alert(
              'Poster Required',
              'Please choose a poster first.'
            );
            return;
          }

          setShowPosterEditor(false);
        }}
        style={{
          backgroundColor: C.primary,
          padding: 16,
          borderRadius: 12,
          alignItems: 'center',
          marginTop: 22
        }}
      >
        <Text style={{
          color: '#FFFFFF',
          fontWeight: '900',
          fontSize: 15
        }}>
          Use This Poster
        </Text>
      </Pressable>

      <Text style={{
        color: C.muted,
        fontSize: 12,
        textAlign: 'center',
        marginTop: 15
      }}>
        This poster will be used for this party only.
      </Text>

    </View>
  );
           }

function renderPosterTemplates() {
  return (
    <View style={{ flex: 1, padding: 16 }}>

      {/* HEADER */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 25
      }}>

        <Pressable
          onPress={() => setShowPosterTemplates(false)}
          style={{
            position: 'absolute',
            left: 0,
            padding: 5
          }}
        >
          <Text style={{
            color: C.primary,
            fontSize: 25,
            fontWeight: '900'
          }}>
            ←
          </Text>
        </Pressable>

        <Text style={{
          color: C.text,
          fontSize: 20,
          fontWeight: '900'
        }}>
          Official TALKZY Posters
        </Text>

      </View>

{/* OFFICIAL POSTER THEMES WILL APPEAR HERE */}

      {/* EMPTY GALLERY */}
      <View style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 25
      }}>

        <Text style={{ fontSize: 55 }}>
          🎉
        </Text>

        <Text style={{
          color: C.text,
          fontSize: 18,
          fontWeight: '900',
          marginTop: 18,
          textAlign: 'center'
        }}>
          No Official Posters Available Yet
        </Text>

        <Text style={{
          color: C.muted,
          fontSize: 13,
          marginTop: 10,
          textAlign: 'center',
          lineHeight: 21
        }}>
          Official TALKZY poster themes will appear here when they are uploaded by the Main Owner or Assistant.
        </Text>

      </View>

    </View>
  );
}

function renderCreateRoomActivity() {
  const hostRoom = activitySelectedRoom || (selectedRoom?.owner_id === session?.user?.id ? selectedRoom : myRooms.find(room => room.owner_id === session?.user?.id && room.status === 'active'));
  const fieldLabel = { color: C.text, fontSize: 14, fontWeight: '900', marginBottom: 7, marginTop: 15 };
  const fieldStyle = { backgroundColor: C.panel2, color: C.text, borderWidth: 1, borderColor: C.line, borderRadius: 11, paddingHorizontal: 13, paddingVertical: 12, fontSize: 14 };
  return (
    <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: Platform.OS === 'android' ? 40 : 16, paddingBottom: 16, backgroundColor: '#263D5C' }}>
      <Modal visible={showActivityDatePicker} transparent animationType="slide" onRequestClose={()=>setShowActivityDatePicker(false)}>
        <View style={{flex:1,backgroundColor:'rgba(0,0,0,0.65)',justifyContent:'flex-end'}}>
          <View style={{backgroundColor:C.panel,borderTopLeftRadius:20,borderTopRightRadius:20,padding:16,maxHeight:'72%'}}>
            <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
              <Text style={{color:C.text,fontSize:17,fontWeight:'900'}}>Select Activity Date</Text>
              <Pressable onPress={()=>setShowActivityDatePicker(false)}><Text style={{color:C.primary,fontWeight:'900'}}>CLOSE</Text></Pressable>
            </View>
            <ScrollView>
              {Array.from({length:120},(_,index)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+index);const value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');return <Pressable key={value} onPress={()=>{setActivityDate(value);setShowActivityDatePicker(false);}} style={{paddingVertical:13,paddingHorizontal:10,borderRadius:9,backgroundColor:activityDate===value?C.panel2:'transparent'}}><Text style={{color:activityDate===value?C.primary:C.text,fontWeight:activityDate===value?'900':'600'}}>{d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</Text></Pressable>;})}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <Modal visible={showActivityTimePicker} transparent animationType="slide" onRequestClose={()=>setShowActivityTimePicker(false)}>
        <View style={{flex:1,backgroundColor:'rgba(0,0,0,0.65)',justifyContent:'flex-end'}}>
          <View style={{backgroundColor:C.panel,borderTopLeftRadius:20,borderTopRightRadius:20,padding:16,maxHeight:'72%'}}>
            <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
              <Text style={{color:C.text,fontSize:17,fontWeight:'900'}}>Select Start Time</Text>
              <Pressable onPress={()=>setShowActivityTimePicker(false)}><Text style={{color:C.primary,fontWeight:'900'}}>CLOSE</Text></Pressable>
            </View>
            <ScrollView>
              {Array.from({length:48},(_,index)=>{const hour=Math.floor(index/2);const minute=index%2?30:0;const value=String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');return <Pressable key={value} onPress={()=>{setActivityStartTime(value);setShowActivityTimePicker(false);}} style={{paddingVertical:13,paddingHorizontal:10,borderRadius:9,backgroundColor:activityStartTime===value?C.panel2:'transparent'}}><Text style={{color:activityStartTime===value?C.primary:C.text,fontWeight:activityStartTime===value?'900':'600'}}>{value}</Text></Pressable>;})}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 18 }}>
        <Pressable onPress={() => setShowCreateRoomActivity(false)} style={{ position: 'absolute', left: 0, padding: 5 }}><Text style={{ color: C.primary, fontSize: 25, fontWeight: '900' }}>←</Text></Pressable>
        <Text style={{ color: C.text, fontSize: 20, fontWeight: '900' }}>Create Activity</Text>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 28 }}>
        <View style={{ backgroundColor: C.panel, borderRadius: 15, borderWidth: 1, borderColor: C.line, padding: 13 }}>
          <Text style={{ color: C.text, fontSize: 16, fontWeight: '900', marginBottom: 10 }}>Activity Poster</Text>
          <Pressable onPress={() => setShowPosterOptions(true)} style={{ height: 165, borderRadius: 12, backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {activityPoster || activityPosterTemplate?.image_url ? <Image source={{ uri: activityPoster || activityPosterTemplate.image_url }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> :
              <><Text style={{ fontSize: 38 }}>🖼️</Text><Text style={{ color: C.primary, fontWeight: '900', marginTop: 8 }}>Upload Activity Poster</Text><Text style={{ color: C.muted, fontSize: 11, marginTop: 4 }}>16:9 image · JPG, PNG or WEBP · max 5 MB</Text></>}
          </Pressable>
          <Text style={fieldLabel}>Activity Name</Text>
          <TextInput value={activityTitle} onChangeText={setActivityTitle} placeholder="Enter activity name" placeholderTextColor={C.muted} maxLength={100} style={fieldStyle} />
          <Text style={fieldLabel}>Welcome Message</Text>
          <TextInput value={activityWelcomeMessage} onChangeText={setActivityWelcomeMessage} placeholder="Write a welcome message" placeholderTextColor={C.muted} maxLength={500} style={fieldStyle} />
          <Text style={fieldLabel}>Activity Description</Text>
          <TextInput value={activityDescription} onChangeText={setActivityDescription} placeholder="Describe your activity..." placeholderTextColor={C.muted} multiline numberOfLines={4} maxLength={2000} textAlignVertical="top" style={[fieldStyle, { minHeight: 95 }]} />
        </View>
        <View style={{ backgroundColor: C.panel, borderRadius: 15, borderWidth: 1, borderColor: C.line, padding: 13, marginTop: 13 }}>
          <Text style={{ color: C.text, fontSize: 16, fontWeight: '900' }}>Activity Schedule</Text>
          <Text style={fieldLabel}>Activity Date</Text>
          <Pressable onPress={() => setShowActivityDatePicker(true)} style={[fieldStyle,{justifyContent:'center'}]}>
            <Text style={{color:activityDate?C.text:C.muted}}>{activityDate || 'Select date'}</Text>
          </Pressable>
          <Text style={fieldLabel}>Start Time</Text>
          <Pressable onPress={() => setShowActivityTimePicker(true)} style={[fieldStyle,{justifyContent:'center'}]}>
            <Text style={{color:activityStartTime?C.text:C.muted}}>{activityStartTime || 'Select start time'}</Text>
          </Pressable>
          <Text style={fieldLabel}>Duration</Text>
          <View style={{flexDirection:'row',gap:8,marginTop:4}}>
            {['2','3','4'].map(hours=><Pressable key={hours} onPress={()=>setActivityDuration(hours)} style={{flex:1,paddingVertical:12,borderRadius:10,alignItems:'center',backgroundColor:activityDuration===hours?C.accent:C.panel2,borderWidth:1,borderColor:activityDuration===hours?C.primary:C.line}}>
              <Text style={{color:C.text,fontWeight:'900'}}>{hours} hrs</Text>
            </Pressable>)}
          </View>
        </View>
        <View style={{ backgroundColor: C.panel, borderRadius: 15, borderWidth: 1, borderColor: C.line, padding: 13, marginTop: 13 }}>
          <Text style={{ color: C.text, fontSize: 16, fontWeight: '900' }}>Invite Guests</Text>
          <Text style={{ color: C.muted, fontSize: 11, marginTop: 5 }}>Optional · Enter TALKZY IDs separated by commas or spaces (up to 100).</Text>
          <TextInput value={activityGuestTalkzyIds} onChangeText={setActivityGuestTalkzyIds} placeholder="e.g. 1234567, 2345678" placeholderTextColor={C.muted} autoCapitalize="none" style={[fieldStyle, { marginTop: 10 }]} />
        </View>
        <TouchableOpacity activeOpacity={0.85} onPress={() => openWallet()} style={{ backgroundColor: C.panel, borderRadius: 15, borderWidth: 1, borderColor: C.line, padding: 13, marginTop: 13 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={{ color: C.text, fontWeight: '900' }}>Creation Fee</Text><View style={{ flex: 1 }} /><Text style={{ color: C.gold, fontWeight: '900' }}>🪙 200 Gold Coins</Text></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 7 }}><Text style={{ color: C.muted, fontSize: 11 }}>Available wallet balance</Text><Text style={{ color: C.gold, fontSize: 12, fontWeight: '900' }}>{Number(walletBalance || 0).toLocaleString('en-IN')} coins</Text></View>
          <Text style={{ color: C.muted, fontSize: 10, marginTop: 5 }}>Tap to open Wallet. Fee is deducted only when publishing succeeds.</Text>
        </TouchableOpacity>
        <Pressable disabled={creatingCommunityActivity} onPress={publishCommunityActivity} style={{ backgroundColor: creatingCommunityActivity ? C.panel2 : C.accent, padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 16, opacity: creatingCommunityActivity ? 0.7 : 1 }}>
          {creatingCommunityActivity ? <ActivityIndicator color="#FFFFFF" /> : <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 15 }}>CREATE NOW</Text>}
        </Pressable>
      </ScrollView>
    </View>
  );
}

function calculateEventEndAt() {
  if (!eventDraft.start_at) return '';

  const match =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(
      eventDraft.start_at.trim()
    );

  if (!match) return '';

  const [, year, month, day, hour, minute] = match;

  const start = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute)
  );

  if (
    start.getFullYear() !== Number(year) ||
    start.getMonth() !== Number(month) - 1 ||
    start.getDate() !== Number(day) ||
    start.getHours() !== Number(hour) ||
    start.getMinutes() !== Number(minute)
  ) {
    return '';
  }

  const end = new Date(start);

  if (eventDraft.duration === '7_days') {
    end.setDate(end.getDate() + 7);
  } else {
    const originalDay = end.getDate();

    end.setDate(1);
    end.setMonth(end.getMonth() + 1);

    const lastDay = new Date(
      end.getFullYear(),
      end.getMonth() + 1,
      0
    ).getDate();

    end.setDate(Math.min(originalDay, lastDay));
  }

  const pad = value => String(value).padStart(2, '0');

  return (
    `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}` +
    ` ${pad(end.getHours())}:${pad(end.getMinutes())}`
  );
}


  // =========================================
  // EVENTS: OFFICIAL EVENT MANAGEMENT LIST
  // =========================================

  function renderEventManagementList() {
    return (
      <View style={{ padding: 16, paddingBottom: 30 }}>

        <TouchableOpacity
          onPress={() => {
            setScreen('main');
            setActiveTab('Me');
          }}
          style={{
            alignSelf: 'flex-start',
            backgroundColor: C.panel,
            borderWidth: 1,
            borderColor: C.line,
            borderRadius: 10,
            paddingVertical: 10,
            paddingHorizontal: 15,
            marginBottom: 20
          }}
        >
          <Text style={{ color: C.text, fontWeight: '800' }}>
            ← Back
          </Text>
        </TouchableOpacity>

        <Text
          style={{
            color: C.text,
            fontSize: 22,
            fontWeight: '900',
            marginBottom: 22
          }}
        >
          Official Event Management
        </Text>

        <TouchableOpacity
          onPress={() => {
  setEventDraft({
    event_name: '',
    poster_uri: null,
    background_uri: null,
    border_uri: null,
    duration: '7_days',
    start_at: '',
    rules: '',
    gifts: [
      { name: '', coin_value: '', image_uri: null },
      { name: '', coin_value: '', image_uri: null },
      { name: '', coin_value: '', image_uri: null }
    ],
    top_rewards: [
      { description: '' },
      { description: '' },
      { description: '' }
    ],
    milestones: []
  });

  setShowEventPreview(false);
  setScreen('eventManagement');
}}
          style={{
            backgroundColor: C.accent,
            borderRadius: 12,
            padding: 16,
            alignItems: 'center',
            marginBottom: 25
          }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>
            + Create New Event
          </Text>
        </TouchableOpacity>

        {/* SCHEDULED EVENTS */}
        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '900',
            marginBottom: 12
          }}
        >
          Scheduled Events
        </Text>

        <View
          style={{
            backgroundColor: C.panel,
            padding: 20,
            borderRadius: 12,
            marginBottom: 25
          }}
        >
          <Text style={{ color: C.muted, textAlign: 'center' }}>
            No Scheduled Events
          </Text>
        </View>

        {/* LIVE EVENTS */}
        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '900',
            marginBottom: 12
          }}
        >
          Live Events
        </Text>

        <View
          style={{
            backgroundColor: C.panel,
            padding: 20,
            borderRadius: 12
          }}
        >
          <Text style={{ color: C.muted, textAlign: 'center' }}>
            No Live Events
          </Text>
        </View>

      </View>
    );
}
           

  // =========================================
  // EVENTS: OFFICIAL EVENT MANAGEMENT
  // =========================================

  function renderEventManagement() {
    return (
      <View style={{ padding: 16, paddingBottom: 30 }}>
         {/* BACK TO EVENT MANAGEMENT LIST */}
      <TouchableOpacity
        onPress={() => {
          setShowEventPreview(false);
          setScreen('eventManagementList');
        }}
        style={{
          alignSelf: 'flex-start',
          backgroundColor: C.panel,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 10,
          paddingVertical: 10,
          paddingHorizontal: 15,
          marginBottom: 18
        }}
      >
        <Text style={{ color: C.text, fontWeight: '800' }}>
          ← Back
        </Text>
      </TouchableOpacity>

        <Text
          style={{
            color: C.text,
            fontSize: 22,
            fontWeight: '900',
            marginBottom: 20
          }}
        >
          Create Official Event
        </Text>

        {/* EVENT NAME */}
        <Text style={{ color: C.text, fontWeight: '800', marginBottom: 8 }}>
          Event Name
        </Text>

        <TextInput
          value={eventDraft.event_name}
          onChangeText={value =>
            setEventDraft(previous => ({
              ...previous,
              event_name: value
            }))
          }
          placeholder="Enter event name"
          placeholderTextColor={C.muted}
          style={{
            backgroundColor: C.panel,
            color: C.text,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: C.line,
            padding: 14,
            marginBottom: 22
          }}
        />

        {/* EVENT POSTER */}
        <Text style={{ color: C.text, fontWeight: '800', marginBottom: 10 }}>
          Event Poster (16:8)
        </Text>

        <TouchableOpacity
          onPress={() => chooseEventImage('poster_uri')}
          style={{
            backgroundColor: C.panel,
            borderWidth: 1,
            borderColor: C.accent,
            borderRadius: 12,
            padding: 15,
            alignItems: 'center',
            marginBottom: 12
          }}
        >
          <Text style={{ color: C.text, fontWeight: '800' }}>
            Upload Event Poster
          </Text>
        </TouchableOpacity>

        {eventDraft.poster_uri && (
          <Image
            source={{ uri: eventDraft.poster_uri }}
            style={{
              width: '100%',
              aspectRatio: 2,
              borderRadius: 10,
              marginBottom: 22
            }}
            resizeMode="cover"
          />
        )}

        {/* EVENT BACKGROUND */}
        <Text style={{ color: C.text, fontWeight: '800', marginBottom: 10 }}>
          Event Background
        </Text>

        <TouchableOpacity
          onPress={() => chooseEventImage('background_uri')}
          style={{
            backgroundColor: C.panel,
            borderWidth: 1,
            borderColor: C.accent,
            borderRadius: 12,
            padding: 15,
            alignItems: 'center',
            marginBottom: 12
          }}
        >
          <Text style={{ color: C.text, fontWeight: '800' }}>
            Upload Event Background
          </Text>
        </TouchableOpacity>

        {eventDraft.background_uri && (
          <Image
            source={{ uri: eventDraft.background_uri }}
            style={{
              width: '100%',
              height: 150,
              borderRadius: 10,
              marginBottom: 22
            }}
            resizeMode="cover"
          />
        )}

        {/* BORDER DESIGN */}
        <Text style={{ color: C.text, fontWeight: '800', marginBottom: 10 }}>
          Event Border Design (Transparent PNG)
        </Text>

        <TouchableOpacity
          onPress={() => chooseEventImage('border_uri')}
          style={{
            backgroundColor: C.panel,
            borderWidth: 1,
            borderColor: C.accent,
            borderRadius: 12,
            padding: 15,
            alignItems: 'center',
            marginBottom: 12
          }}
        >
          <Text style={{ color: C.text, fontWeight: '800' }}>
            Upload Border Design
          </Text>
        </TouchableOpacity>
        {eventDraft.border_uri && (
          <Image
            source={{ uri: eventDraft.border_uri }}
            style={{
              width: '100%',
              height: 150,
              marginBottom: 22
            }}
            resizeMode="contain"
          />
        )}
             

        
        {/* EVENT GIFTS */}
        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '900',
            marginBottom: 15
          }}
        >
          Event Gifts (Exactly 3)
        </Text>

        {eventDraft.gifts.map((gift, index) => (
          <View
            key={index}
            style={{
              backgroundColor: C.panel,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: C.line,
              padding: 14,
              marginBottom: 15
            }}
          >
            <Text
              style={{
                color: C.accent,
                fontWeight: '900',
                fontSize: 15,
                marginBottom: 12
              }}
            >
              Gift {index + 1}
            </Text>

            <TouchableOpacity
              onPress={() => chooseEventImage(null, index)}
              style={{
                backgroundColor: C.panel2,
                borderRadius: 10,
                padding: 14,
                alignItems: 'center',
                marginBottom: 12
              }}
            >
              <Text style={{ color: C.text, fontWeight: '800' }}>
                {gift.image_uri ? 'Change Gift Image' : 'Upload Gift Image'}
              </Text>
            </TouchableOpacity>

            {gift.image_uri && (
              <Image
                source={{ uri: gift.image_uri }}
                style={{
                  width: 85,
                  height: 85,
                  alignSelf: 'center',
                  marginBottom: 12
                }}
                resizeMode="contain"
              />
            )}

            <TextInput
              value={gift.name}
              onChangeText={value => {
                setEventDraft(previous => {
                  const updatedGifts = [...previous.gifts];
                  updatedGifts[index] = {
                    ...updatedGifts[index],
                    name: value
                  };
                  return { ...previous, gifts: updatedGifts };
                });
              }}
              placeholder="Enter gift name"
              placeholderTextColor={C.muted}
              style={{
                backgroundColor: C.panel2,
                color: C.text,
                borderRadius: 9,
                padding: 12,
                marginBottom: 10
              }}
            />

            <TextInput
              value={gift.coin_value}
              onChangeText={value => {
                setEventDraft(previous => {
                  const updatedGifts = [...previous.gifts];
                  updatedGifts[index] = {
                    ...updatedGifts[index],
                    coin_value: value
                  };
                  return { ...previous, gifts: updatedGifts };
                });
              }}
              placeholder="Gift coin value"
              placeholderTextColor={C.muted}
              keyboardType="numeric"
              style={{
                backgroundColor: C.panel2,
                color: C.text,
                borderRadius: 9,
                padding: 12
              }}
            />
          </View>
        ))}
         
        {/* EVENT DURATION */}
        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '900',
            marginTop: 10,
            marginBottom: 12
          }}
        >
          Event Duration
        </Text>

        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 22 }}>
          {[
            { label: '7 Days', value: '7_days' },
            { label: '1 Month', value: '1_month' }
          ].map(option => (
            <TouchableOpacity
              key={option.value}
              onPress={() =>
                setEventDraft(previous => ({
                  ...previous,
                  duration: option.value
                }))
              }
              style={{
                flex: 1,
                padding: 15,
                borderRadius: 10,
                alignItems: 'center',
                backgroundColor:
                  eventDraft.duration === option.value
                    ? C.accent
                    : C.panel,
                borderWidth: 1,
                borderColor: C.line
              }}
            >
              <Text style={{ color: C.text, fontWeight: '800' }}>
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* EVENT START DATE AND TIME */}
        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '900',
            marginBottom: 10
          }}
        >
          Event Start Date & Time
        </Text>

        <TextInput
          value={eventDraft.start_at}
          onChangeText={value =>
            setEventDraft(previous => ({
              ...previous,
              start_at: value
            }))
          }
          placeholder="YYYY-MM-DDTHH:MM"
          placeholderTextColor={C.muted}
          style={{
            backgroundColor: C.panel,
            color: C.text,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: C.line,
            padding: 14,
            marginBottom: 10
          }}
        />

        <Text style={{ color: C.muted, fontSize: 12, marginBottom: 20 }}>
          Enter the scheduled start time in India local time. The event end
          time will be calculated automatically from the selected duration.
        </Text>

        {/* AUTOMATIC EVENT END TIME */}
        <View
          style={{
            backgroundColor: C.panel,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: C.line,
            padding: 14,
            marginBottom: 22
          }}
        >
          <Text
            style={{
              color: C.text,
              fontWeight: '800',
              marginBottom: 8
            }}
          >
            Automatically Calculated End Date & Time
          </Text>

          <Text
            style={{
              color: C.accent,
              fontSize: 16,
              fontWeight: '900'
            }}
          >
            {calculateEventEndAt() || 'Enter a valid start date and time'}
          </Text>
        </View>


     {/* EVENT RULES */}
        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '900',
            marginTop: 10,
            marginBottom: 12
          }}
        >
          Event Rules
        </Text>

        <TextInput
          value={eventDraft.rules}
          onChangeText={value =>
            setEventDraft(previous => ({
              ...previous,
              rules: value
            }))
          }
          placeholder="Write the rules and conditions of this event..."
          placeholderTextColor={C.muted}
          multiline
          textAlignVertical="top"
          style={{
            backgroundColor: C.panel,
            color: C.text,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: C.line,
            padding: 14,
            minHeight: 130,
            marginBottom: 22
          }}
        />

        {/* TOP 3 WINNER REWARDS */}
        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '900',
            marginBottom: 14
          }}
        >
          Top 3 Winner Rewards
        </Text>

        {eventDraft.top_rewards.map((reward, index) => (
          <View
            key={index}
            style={{
              backgroundColor: C.panel,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: C.line,
              padding: 14,
              marginBottom: 12
            }}
          >
            <Text
              style={{
                color: C.gold,
                fontWeight: '900',
                marginBottom: 10
              }}
            >
              {['🥇 First Place', '🥈 Second Place', '🥉 Third Place'][index]}
            </Text>

            <TextInput
              value={reward.description}
              onChangeText={value => {
                setEventDraft(previous => {
                  const updatedRewards = [...previous.top_rewards];

                  updatedRewards[index] = {
                    ...updatedRewards[index],
                    description: value
                  };

                  return {
                    ...previous,
                    top_rewards: updatedRewards
                  };
                });
              }}
              placeholder="Describe the winner reward..."
              placeholderTextColor={C.muted}
              multiline
              style={{
                backgroundColor: C.panel2,
                color: C.text,
                borderRadius: 9,
                padding: 12,
                minHeight: 65
              }}
            />
          </View>
        ))}
             
        {/* EVENT MILESTONES */}
        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '900',
            marginTop: 12,
            marginBottom: 12
          }}
        >
          Event Milestones
        </Text>

        <Text
          style={{
            color: C.muted,
            fontSize: 12,
            marginBottom: 14
          }}
        >
          Add as many milestones as needed. Each milestone can reward gifts, coins, or VIP.
        </Text>

        {eventDraft.milestones.map((milestone, index) => (
          <View
            key={milestone.id || index}
            style={{
              backgroundColor: C.panel,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: C.line,
              padding: 14,
              marginBottom: 14
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 14
              }}
            >
              <Text style={{ color: C.accent, fontWeight: '900' }}>
                Milestone {index + 1}
              </Text>

              <TouchableOpacity
                onPress={() =>
                  setEventDraft(previous => ({
                    ...previous,
                    milestones: previous.milestones.filter(
                      (_, i) => i !== index
                    )
                  }))
                }
              >
                <Text style={{ color: C.danger, fontWeight: '800' }}>
                  Remove
                </Text>
              </TouchableOpacity>
            </View>

            <TextInput
              value={milestone.target}
              onChangeText={value => {
                setEventDraft(previous => {
                  const updated = [...previous.milestones];
                  updated[index] = {
                    ...updated[index],
                    target: value
                  };
                  return { ...previous, milestones: updated };
                });
              }}
              placeholder="Target coins spent"
              placeholderTextColor={C.muted}
              keyboardType="numeric"
              style={{
                backgroundColor: C.panel2,
                color: C.text,
                borderRadius: 9,
                padding: 12,
                marginBottom: 14
              }}
            />

            <Text
              style={{
                color: C.text,
                fontWeight: '800',
                marginBottom: 10
              }}
            >
              Reward Type
            </Text>

            <View
              style={{
                flexDirection: 'row',
                gap: 8,
                marginBottom: 14
              }}
            >
              {['gift', 'coins', 'vip'].map(type => (
                <TouchableOpacity
                  key={type}
                  onPress={() => {
                    setEventDraft(previous => {
                      const updated = [...previous.milestones];
                      updated[index] = {
                        ...updated[index],
                        reward_type: type
                      };
                      return { ...previous, milestones: updated };
                    });
                  }}
                  style={{
                    flex: 1,
                    padding: 11,
                    borderRadius: 9,
                    alignItems: 'center',
                    backgroundColor:
                      milestone.reward_type === type
                        ? C.accent
                        : C.panel2
                  }}
                >
                  <Text style={{ color: C.text, fontWeight: '800' }}>
                    {type.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              value={milestone.reward_description}
              onChangeText={value => {
                setEventDraft(previous => {
                  const updated = [...previous.milestones];
                  updated[index] = {
                    ...updated[index],
                    reward_description: value
                  };
                  return { ...previous, milestones: updated };
                });
              }}
              placeholder="Describe the milestone reward..."
              placeholderTextColor={C.muted}
              multiline
              style={{
                backgroundColor: C.panel2,
                color: C.text,
                borderRadius: 9,
                padding: 12,
                minHeight: 65
              }}
            />
          </View>
        ))}

        <TouchableOpacity
          onPress={() =>
            setEventDraft(previous => ({
              ...previous,
              milestones: [
                ...previous.milestones,
                {
                  id: `milestone-${Date.now()}`,
                  target: '',
                  reward_type: 'coins',
                  reward_description: ''
                }
              ]
            }))
          }
          style={{
            backgroundColor: C.panel,
            borderWidth: 1,
            borderColor: C.accent,
            borderRadius: 10,
            padding: 15,
            alignItems: 'center',
            marginBottom: 20
          }}
        >
          <Text style={{ color: C.accent, fontWeight: '900' }}>
            + Add Another Milestone
          </Text>
        </TouchableOpacity>
                     {/* PREVIEW EVENT BUTTON */}
        <TouchableOpacity
          onPress={handlePreviewEvent}
          style={{
            backgroundColor: C.accent,
            borderRadius: 12,
            padding: 16,
            alignItems: 'center',
            marginTop: 5,
            marginBottom: 20
          }}
        >
          <Text
            style={{
              color: '#FFFFFF',
              fontSize: 16,
              fontWeight: '900'
            }}
          >
            Preview Event
          </Text>
        </TouchableOpacity>

      </View>
    );
                 }


function renderEventPreview() {
  return (
    <View style={{ padding: 16, paddingBottom: 35 }}>
   


      {/* BACK TO EVENT EDITING */}
      <TouchableOpacity
        onPress={() => setShowEventPreview(false)}
        style={{
          alignSelf: 'flex-start',
          backgroundColor: C.panel,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 10,
          paddingVertical: 11,
          paddingHorizontal: 16,
          marginBottom: 18
        }}
      >
        <Text style={{ color: C.text, fontWeight: '800' }}>
          ← Back to Edit
        </Text>
      </TouchableOpacity>

      <Text
        style={{
          color: C.text,
          fontSize: 22,
          fontWeight: '900',
          marginBottom: 18
        }}
      >
        Preview Official Event
      </Text>
         
      

      {/* EVENT POSTER */}
      {eventDraft.poster_uri ? (
        <Image
          source={{ uri: eventDraft.poster_uri }}
          style={{
            width: '100%',
            aspectRatio: 2,
            borderRadius: 12,
            marginBottom: 18
          }}
          resizeMode="cover"
        />
      ) : (
        <View
          style={{
            width: '100%',
            aspectRatio: 2,
            backgroundColor: C.panel,
            borderRadius: 12,
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 18
          }}
        >
          <Text style={{ color: C.muted }}>
            Event Poster Not Selected
          </Text>
        </View>
      )}

      {/* EVENT NAME */}
      <Text
        style={{
          color: C.text,
          fontSize: 21,
          fontWeight: '900',
          marginBottom: 18
        }}
      >
        {eventDraft.event_name || 'Untitled Event'}
      </Text>

      {/* EVENT BACKGROUND */}
      <Text style={{ color: C.text, fontWeight: '900', marginBottom: 10 }}>
        Event Background
      </Text>

      {eventDraft.background_uri ? (
        <Image
          source={{ uri: eventDraft.background_uri }}
          style={{
            width: '100%',
            height: 150,
            borderRadius: 10,
            marginBottom: 18
          }}
          resizeMode="cover"
        />
      ) : (
        <Text style={{ color: C.muted, marginBottom: 18 }}>
          No background selected
        </Text>
      )}

      {/* BORDER DESIGN */}
      <Text style={{ color: C.text, fontWeight: '900', marginBottom: 10 }}>
        Border Design
      </Text>

      {eventDraft.border_uri ? (
        <Image
          source={{ uri: eventDraft.border_uri }}
          style={{
            width: '100%',
            height: 150,
            marginBottom: 18
          }}
          resizeMode="contain"
        />
      ) : (
        <Text style={{ color: C.muted, marginBottom: 18 }}>
          No border design selected
        </Text>
      )}

      {/* EVENT DURATION */}
      <Text style={{ color: C.text, fontWeight: '900', marginBottom: 8 }}>
        Event Duration
      </Text>

      <Text style={{ color: C.muted, marginBottom: 18 }}>
        {eventDraft.duration === '7_days' ? '7 Days' : '1 Month'}
      </Text>

      {/* EVENT SCHEDULE */}
      <Text style={{ color: C.text, fontWeight: '900', marginBottom: 8 }}>
        Event Start
      </Text>

      <Text style={{ color: C.muted, marginBottom: 14 }}>
        {eventDraft.start_at || 'Not selected'}
      </Text>

      <Text style={{ color: C.text, fontWeight: '900', marginBottom: 8 }}>
        Event End
      </Text>

      <Text style={{ color: C.accent, marginBottom: 22 }}>
        {calculateEventEndAt() || 'Not calculated'}
      </Text>

      {/* EVENT GIFTS */}
      <Text style={{ color: C.text, fontSize: 18, fontWeight: '900', marginBottom: 14 }}>
        Event Gifts
      </Text>

      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 22 }}>
        {eventDraft.gifts.map((gift, index) => (
          <View
            key={index}
            style={{
              flex: 1,
              backgroundColor: C.panel,
              borderRadius: 10,
              padding: 8,
              alignItems: 'center'
            }}
          >
            {gift.image_uri ? (
              <Image
                source={{ uri: gift.image_uri }}
                style={{ width: 55, height: 55 }}
                resizeMode="contain"
              />
            ) : (
              <Text style={{ fontSize: 28 }}>🎁</Text>
            )}

            <Text style={{ color: C.text, fontWeight: '800', textAlign: 'center' }}>
              {gift.name || `Gift ${index + 1}`}
            </Text>

            <Text style={{ color: C.gold, fontSize: 12 }}>
              {gift.coin_value || '0'} Coins
            </Text>
          </View>
        ))}
      </View>

      {/* EVENT RULES */}
      <Text style={{ color: C.text, fontSize: 18, fontWeight: '900', marginBottom: 10 }}>
        Event Rules
      </Text>

      <Text style={{ color: C.muted, marginBottom: 22 }}>
        {eventDraft.rules || 'No rules added yet.'}
      </Text>

      {/* TOP 3 REWARDS */}
      <Text style={{ color: C.text, fontSize: 18, fontWeight: '900', marginBottom: 12 }}>
        Top 3 Winner Rewards
      </Text>

      {eventDraft.top_rewards.map((reward, index) => (
        <View
          key={index}
          style={{
            backgroundColor: C.panel,
            padding: 12,
            borderRadius: 10,
            marginBottom: 10
          }}
        >
          <Text style={{ color: C.gold, fontWeight: '900' }}>
            {['🥇 First Place', '🥈 Second Place', '🥉 Third Place'][index]}
          </Text>

          <Text style={{ color: C.muted, marginTop: 6 }}>
            {reward.description || 'No reward added'}
          </Text>
        </View>
      ))}

      {/* MILESTONES */}
      <Text style={{ color: C.text, fontSize: 18, fontWeight: '900', marginTop: 14, marginBottom: 12 }}>
        Event Milestones
      </Text>

      {eventDraft.milestones.length === 0 ? (
        <Text style={{ color: C.muted }}>
          No milestones added yet.
        </Text>
      ) : (
        eventDraft.milestones.map((milestone, index) => (
          <View
            key={milestone.id || index}
            style={{
              backgroundColor: C.panel,
              padding: 12,
              borderRadius: 10,
              marginBottom: 10
            }}
          >
            <Text style={{ color: C.accent, fontWeight: '900' }}>
              Milestone {index + 1}
            </Text>

            <Text style={{ color: C.text, marginTop: 6 }}>
              Target: {milestone.target || 'Not set'} Coins
            </Text>

            <Text style={{ color: C.text, marginTop: 5 }}>
              Reward Type: {(milestone.reward_type || 'coins').toUpperCase()}
            </Text>

            <Text style={{ color: C.muted, marginTop: 5 }}>
              {milestone.reward_description || 'No reward description'}
            </Text>
          </View>
        ))
      )}

      {/* PUBLISH EVENT BUTTON */}
      <TouchableOpacity
        disabled={true}
        style={{
          backgroundColor: C.panel2,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 12,
          padding: 17,
          alignItems: 'center',
          marginTop: 22,
          opacity: 0.55
        }}
      >
        <Text
          style={{
            color: C.muted,
            fontSize: 16,
            fontWeight: '900'
          }}
        >
          Publish Event
        </Text>
      </TouchableOpacity>

         
    </View>
  );
         }
           
function handlePreviewEvent() {
  if (!eventDraft.event_name.trim()) {
    Alert.alert('Missing Information', 'Please enter the event name.');
    return;
  }

  if (!eventDraft.poster_uri) {
    Alert.alert('Missing Information', 'Please upload the event poster.');
    return;
  }

  if (!eventDraft.background_uri) {
    Alert.alert('Missing Information', 'Please upload the event background.');
    return;
  }

  if (!eventDraft.border_uri) {
    Alert.alert('Missing Information', 'Please upload the border design.');
    return;
  }

  for (let i = 0; i < 3; i++) {
    const gift = eventDraft.gifts[i];

    if (
      !gift ||
      !gift.image_uri ||
      !gift.name.trim() ||
      !/^[1-9]\d*$/.test(String(gift.coin_value).trim())
    ) {
      Alert.alert(
        'Incomplete Gift',
        `Please complete Gift ${i + 1}: image, name and a valid coin value.`
      );
      return;
    }
  }

  const startValue = eventDraft.start_at.trim();
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(startValue);

  if (!dateMatch) {
    Alert.alert(
      'Invalid Start Time',
      'Enter the date and time in YYYY-MM-DDTHH:MM format.'
    );
    return;
  }

  const [, year, month, day, hour, minute] = dateMatch;
  const startDate = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute)
  );

  if (
    startDate.getFullYear() !== Number(year) ||
    startDate.getMonth() !== Number(month) - 1 ||
    startDate.getDate() !== Number(day) ||
    startDate.getHours() !== Number(hour) ||
    startDate.getMinutes() !== Number(minute)
  ) {
    Alert.alert('Invalid Start Time', 'Please enter a valid date and time.');
    return;
  }

  if (!eventDraft.rules.trim()) {
    Alert.alert('Missing Information', 'Please enter the event rules.');
    return;
  }
   if (startDate.getTime() <= Date.now()) {
    Alert.alert(
      'Invalid Start Time',
      'The event start time must be in the future.'
    );
    return;
   }

  for (let i = 0; i < 3; i++) {
    if (!eventDraft.top_rewards[i]?.description.trim()) {
      Alert.alert(
        'Missing Reward',
        `Please enter the reward for position ${i + 1}.`
      );
      return;
    }
  }

  for (let i = 0; i < eventDraft.milestones.length; i++) {
    const milestone = eventDraft.milestones[i];

    if (
  !/^[1-9]\d*$/.test(String(milestone.target).trim()) ||
  !milestone.reward_description.trim()
){
      Alert.alert(
        'Incomplete Milestone',
        `Please complete Milestone ${i + 1}, or remove it.`
      );
      return;
    }
  }

  setShowEventPreview(true);
                }

           
// =========================================
// EVENTS: HOT EVENT FRONT PAGE
// =========================================

function renderEventFront() {
  const eventName = selectedOfficialEvent?.event_name || selectedOfficialEvent?.name || 'TALKZY Event';
  return (
    <View style={{ flex: 1, padding: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
        <TouchableOpacity onPress={() => setScreen(eventFrontReturnScreen)} style={{ paddingRight: 14, paddingVertical: 5 }}>
          <Text style={{ color: C.text, fontSize: 28 }}>‹</Text>
        </TouchableOpacity>
        <Text numberOfLines={1} style={{ color: C.text, fontSize: 18, fontWeight: '900', flex: 1 }}>Event Preview</Text>
      </View>
      <Pressable onPress={() => openOfficialEvent(selectedOfficialEvent)} style={{ borderRadius: 16, overflow: 'hidden', backgroundColor: C.panel, borderWidth: 1, borderColor: '#D6A84F' }}>
        {selectedOfficialEvent?.poster_url ? (
          <Image source={{ uri: selectedOfficialEvent.poster_url }} style={{ width: '100%', aspectRatio: 1.65 }} resizeMode="cover" />
        ) : (
          <View style={{ width: '100%', aspectRatio: 1.65, alignItems: 'center', justifyContent: 'center', backgroundColor: '#21183D' }}>
            <Text style={{ color: '#D6A84F', fontSize: 34 }}>🏆</Text>
            <Text style={{ color: C.muted, marginTop: 6 }}>EVENT POSTER</Text>
          </View>
        )}
        <View style={{ padding: 16 }}>
          <Text style={{ color: C.text, fontSize: 20, fontWeight: '900' }}>{eventName}</Text>
          <Text style={{ color: C.muted, fontSize: 12, marginTop: 7 }}>Tap this event again to open its full event page.</Text>
          <Text style={{ color: C.accent, fontSize: 13, fontWeight: '900', marginTop: 15 }}>OPEN FULL EVENT PAGE  ›</Text>
        </View>
      </Pressable>
    </View>
  );
}

// =========================================
// EVENTS: EVENT DETAIL PAGE
// =========================================

function renderEventDetail() {
  const eventName =
    selectedOfficialEvent?.event_name ||
    selectedOfficialEvent?.name ||
    'Event Details';

  return (
    <View style={{ flex: 1, paddingBottom: 20 }}>

      {/* EVENT DETAIL HEADER */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: 14,
          borderBottomWidth: 1,
          borderBottomColor: C.line,
          marginBottom: 18
        }}
      >
        <TouchableOpacity
          onPress={closeOfficialEvent}
          style={{ paddingRight: 14, paddingVertical: 5 }}
        >
          <Text style={{ color: C.text, fontSize: 28 }}>
            ‹
          </Text>
        </TouchableOpacity>

        <Text
          style={{
            color: C.text,
            fontSize: 18,
            fontWeight: '800',
            flex: 1
          }}
          numberOfLines={1}
        >
          {eventName}
        </Text>
      </View>

      
      {/* EVENT BANNER */}
<View
  style={{
    width: '100%',
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: C.panel,
    borderWidth: 1,
    borderColor: '#D6A84F',
    marginBottom: 18
  }}
>
  {selectedOfficialEvent?.poster_url ? (
    <Image
      source={{ uri: selectedOfficialEvent.poster_url }}
      style={{
        width: '100%',
        aspectRatio: 2
      }}
      resizeMode="cover"
    />
  ) : (
    <View
      style={{
        width: '100%',
        aspectRatio: 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#21183D'
      }}
    >
      <Text
        style={{
          color: '#D6A84F',
          fontSize: 16,
          fontWeight: '800'
        }}
      >
        EVENT BANNER
      </Text>
    </View>
  )}
</View>

      {/* REWARDS & RULES BUTTON */}
      <TouchableOpacity
        onPress={() => setEventInfoPopup('options')}
        style={{
          backgroundColor: C.panel,
          borderWidth: 1,
          borderColor: C.accent,
          borderRadius: 12,
          padding: 15,
          marginBottom: 20,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <Text
          style={{
            color: C.text,
            fontSize: 15,
            fontWeight: '800'
          }}
        >
          Rewards & Rules
        </Text>

        <Text style={{ color: C.accent, fontSize: 20 }}>
          ›
        </Text>
      </TouchableOpacity>

{/* EVENT GIFTS */}
      <View
        style={{
          backgroundColor: C.panel,
          borderRadius: 12,
          padding: 15,
          marginBottom: 20
        }}
      >
        <Text
          style={{
            color: C.text,
            fontSize: 17,
            fontWeight: '800',
            marginBottom: 15
          }}
        >
          Event Gifts
        </Text>

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: 10
          }}
        >
          {(selectedOfficialEvent?.gifts || []).slice(0, 3).map((item, index) => (
            <View
              key={item.id || index}
              style={{
                flex: 1,
                alignItems: 'center',
                backgroundColor: C.panel2,
                borderRadius: 10,
                paddingVertical: 15,
                paddingHorizontal: 5
              }}
            >
              {item.image_url ? (
  <Image
    source={{ uri: item.image_url }}
    style={{
      width: 55,
      height: 55,
      resizeMode: 'contain'
    }}
  />
) : (
  <Text style={{ fontSize: 28 }}>
    🎁
  </Text>
)}

              <Text
                style={{
                  color: C.text,
                  fontSize: 12,
                  fontWeight: '800',
                  marginTop: 8
                }}
              >
                {item.name || `Gift ${index + 1}`}
              </Text>

              <Text
                style={{
                  color: C.gold,
                  fontSize: 12,
                  marginTop: 5
                }}
              >
                {Number(item.coin_value || 0).toLocaleString()} Coins
              </Text>
            </View>
          ))}
        </View>
      </View>

{/* COMPACT EVENT COUNTDOWN */}
<View
  style={{
    backgroundColor: '#24144D',
    borderWidth: 1,
    borderColor: '#9B79FF',
    borderRadius: 8,
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginBottom: 16,
    alignItems: 'center'
  }}
>
  <View
    style={{
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 6
    }}
  >
    <Text
      style={{
        color: '#FFD36B',
        fontSize: 10,
        fontWeight: '900'
      }}
    >
      ENDS IN
    </Text>

    <Text
      style={{
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '900'
      }}
    >
      {eventCountdown.days}d : {eventCountdown.hours}h : {eventCountdown.minutes}m : {eventCountdown.seconds}s
    </Text>
  </View>
</View>


           
      {/* RANK AND TASKS NAVIGATION */}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: C.panel,
          borderRadius: 12,
          padding: 5,
          marginBottom: 18
        }}
      >
        {['rank', 'tasks'].map(section => (
          <TouchableOpacity
            key={section}
            onPress={() => setActiveEventSection(section)}
            style={{
              flex: 1,
              paddingVertical: 12,
              alignItems: 'center',
              borderRadius: 9,
              backgroundColor:
                activeEventSection === section
                  ? C.accent
                  : 'transparent'
            }}
          >
            <Text
              style={{
                color: C.text,
                fontSize: 15,
                fontWeight: '800'
              }}
            >
              {section === 'rank' ? 'Rank' : 'Tasks'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

         {/* RANK SECTION */}
{activeEventSection === 'rank' && (
  <View
    style={{
      backgroundColor: C.panel,
      borderRadius: 14,
      padding: 14,
      marginBottom: 20
    }}
  >
    {/* LEADERBOARD TITLE */}
    <Text
      style={{
        color: C.text,
        fontSize: 18,
        fontWeight: '900',
        marginBottom: 5
      }}
    >
      🏆 Event Leaderboard
    </Text>

    <Text
      style={{
        color: C.muted,
        fontSize: 11,
        marginBottom: 16
      }}
    >
      Top 30 event participants
    </Text>

    {/* TOP 30 LEADERBOARD */}
    {Array.from({ length: 30 }, (_, index) => index + 1).map(rank => (
      <View
        key={rank}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor:
            rank === 1 ? '#3A3020' :
            rank === 2 ? '#292D38' :
            rank === 3 ? '#382820' :
            C.panel2,
          borderWidth: rank <= 3 ? 1 : 0,
          borderColor:
            rank === 1 ? '#D6A84F' :
            rank === 2 ? '#AAB5C5' :
            rank === 3 ? '#B87950' :
            'transparent',
          borderRadius: rank <= 3 ? 12 : 9,
          padding: rank <= 3 ? 13 : 10,
          marginBottom: 8
        }}
      >
        {/* RANK NUMBER */}
        <View
          style={{
            width: 32,
            alignItems: 'center',
            marginRight: 8
          }}
        >
          <Text
            style={{
              color:
                rank === 1 ? '#FFD36B' :
                rank === 2 ? '#C7D2E0' :
                rank === 3 ? '#CD8B5B' :
                C.muted,
              fontSize: rank <= 3 ? 18 : 13,
              fontWeight: '900'
            }}
          >
            {rank === 1 ? '🥇' :
             rank === 2 ? '🥈' :
             rank === 3 ? '🥉' :
             rank}
          </Text>
        </View>

        {/* PLAYER AVATAR */}
        <View
          style={{
            width: rank <= 3 ? 44 : 34,
            height: rank <= 3 ? 44 : 34,
            borderRadius: rank <= 3 ? 22 : 17,
            backgroundColor: C.panel,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 10,
            borderWidth: rank === 1 ? 2 : 0,
            borderColor: '#D6A84F'
          }}
        >
          <Text style={{ fontSize: rank <= 3 ? 21 : 16 }}>
            👤
          </Text>
        </View>

        {/* PLAYER INFORMATION */}
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: rank === 1 ? '#FFD36B' : C.text,
              fontSize: rank <= 3 ? 14 : 12,
              fontWeight: '900'
            }}
          >
            {rank === 1 ? '👑 Top Champion' :
             rank === 2 ? 'Silver Champion' :
             rank === 3 ? 'Bronze Champion' :
             'Player'}
          </Text>

          <Text
            style={{
              color: C.muted,
              fontSize: 10,
              marginTop: 4
            }}
          >
            TALKZY ID: —
          </Text>
        </View>

        {/* COINS */}
        <View
          style={{
            alignItems: 'flex-end'
          }}
        >
          <Text
            style={{
              color: rank <= 3 ? '#FFD36B' : C.gold,
              fontSize: rank <= 3 ? 13 : 11,
              fontWeight: '900'
            }}
          >
            0
          </Text>

          <Text
            style={{
              color: C.muted,
              fontSize: 9,
              marginTop: 2
            }}
          >
            Coins
          </Text>
        </View>
      </View>
    ))}

    {/* MY CONTRIBUTION */}
    <View
      style={{
        borderTopWidth: 1,
        borderTopColor: C.line,
        paddingTop: 16,
        marginTop: 8
      }}
    >
      <Text
        style={{
          color: C.accent,
          fontSize: 15,
          fontWeight: '900',
          marginBottom: 12
        }}
      >
        💎 My Contribution
      </Text>

      <View
        style={{
          backgroundColor: C.panel2,
          borderWidth: 1,
          borderColor: C.accent,
          borderRadius: 12,
          padding: 13,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        {/* MY PROFILE */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            flex: 1
          }}
        >
          <View
            style={{
              width: 42,
              height: 42,
              borderRadius: 21,
              backgroundColor: C.panel,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 10,
              overflow: 'hidden'
            }}
          >
            {profile?.avatar_url ? (
              <Image
                source={{ uri: profile.avatar_url }}
                style={{ width: 42, height: 42 }}
              />
            ) : (
              <Text style={{ fontSize: 20 }}>👤</Text>
            )}
          </View>

          <View style={{ flex: 1 }}>
            <Text
              style={{
                color: C.text,
                fontWeight: '900',
                fontSize: 13
              }}
            >
              {profile?.display_name || 'Your Name'}
            </Text>

            <Text
              style={{
                color: C.muted,
                fontSize: 10,
                marginTop: 4
              }}
            >
              TALKZY ID: {profile?.talkzy_id || '—'}
            </Text>
          </View>
        </View>

        {/* MY COINS */}
        <View style={{ alignItems: 'center' }}>
          <Text
            style={{
              color: C.gold,
              fontSize: 16,
              fontWeight: '900'
            }}
          >
            {walletBalance.toLocaleString()}
          </Text>

          <Text
            style={{
              color: C.muted,
              fontSize: 10,
              marginTop: 2
            }}
          >
            Coins
          </Text>
        </View>
      </View>
    </View>
  </View>
)}

      {/* TASKS SECTION */}
{activeEventSection === 'tasks' && (
  <View
    style={{
      backgroundColor: C.panel,
      borderRadius: 14,
      padding: 14,
      marginBottom: 20
    }}
  >
    {/* SECTION HEADER */}
    <Text
      style={{
        color: C.text,
        fontSize: 18,
        fontWeight: '900',
        marginBottom: 5
      }}
    >
      🏆 Event Milestones
    </Text>

    <Text
      style={{
        color: C.muted,
        fontSize: 11,
        marginBottom: 16
      }}
    >
      Complete milestones to unlock event rewards
    </Text>

    {/* MILESTONE CARDS */}
    {(selectedOfficialEvent?.milestones || []).map((task, index) => (
      <View
        key={task.id || index}
        style={{
          backgroundColor: C.panel2,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 12,
          padding: 14,
          marginBottom: 12
        }}
      >
        {/* MILESTONE TITLE */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <Text
            style={{
              color: C.text,
              fontSize: 14,
              fontWeight: '900'
            }}
          >
            🎯 Milestone {index + 1}
          </Text>

          <View
            style={{
              backgroundColor: '#34264F',
              borderRadius: 7,
              paddingHorizontal: 9,
              paddingVertical: 5
            }}
          >
            <Text
              style={{
                color: '#C7A8FF',
                fontSize: 10,
                fontWeight: '900'
              }}
            >
              TARGET
            </Text>
          </View>
        </View>

        {/* TARGET */}
        <Text
          style={{
            color: C.text,
            fontSize: 13,
            fontWeight: '700',
            marginTop: 10
          }}
        >
          {task.target}
        </Text>

        {/* REWARD */}
        <View
          style={{
            backgroundColor: '#33291A',
            borderRadius: 8,
            padding: 10,
            marginTop: 12
          }}
        >
          <Text
            style={{
              color: '#FFD36B',
              fontSize: 11,
              fontWeight: '900',
              marginBottom: 4
            }}
          >
            🎁 MILESTONE REWARD
          </Text>

          <Text
            style={{
              color: C.gold,
              fontSize: 13,
              fontWeight: '800'
            }}
          >
            {task.reward_description}
          </Text>
        </View>

        {/* PROGRESS */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 14,
            marginBottom: 7
          }}
        >
          <Text
            style={{
              color: C.text,
              fontSize: 11,
              fontWeight: '800'
            }}
          >
            Progress
          </Text>

          <Text
            style={{
              color: C.accent,
              fontSize: 11,
              fontWeight: '900'
            }}
          >
            0%
          </Text>
        </View>

        {/* PROGRESS BAR */}
        <View
          style={{
            height: 8,
            backgroundColor: C.line,
            borderRadius: 10,
            overflow: 'hidden'
          }}
        >
          <View
            style={{
              width: '0%',
              height: 8,
              backgroundColor: C.accent,
              borderRadius: 10
            }}
          />
        </View>

        {/* STATUS */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginTop: 10
          }}
        >
          <View
            style={{
              backgroundColor: '#382626',
              borderRadius: 6,
              paddingHorizontal: 8,
              paddingVertical: 5
            }}
          >
            <Text
              style={{
                color: '#FF9999',
                fontSize: 10,
                fontWeight: '900'
              }}
            >
              ● NOT COMPLETED
            </Text>
          </View>

          <Text
            style={{
              color: C.muted,
              fontSize: 10,
              marginLeft: 8
            }}
          >
            Reward not received
          </Text>
        </View>
      </View>
    ))}

    {/* EMPTY STATE */}
    {(selectedOfficialEvent?.milestones || []).length === 0 && (
      <View
        style={{
          backgroundColor: C.panel2,
          borderRadius: 10,
          padding: 22,
          alignItems: 'center'
        }}
      >
        <Text style={{ fontSize: 30 }}>🎯</Text>

        <Text
          style={{
            color: C.text,
            fontWeight: '800',
            marginTop: 10
          }}
        >
          No Milestones Yet
        </Text>

        <Text
          style={{
            color: C.muted,
            fontSize: 11,
            textAlign: 'center',
            marginTop: 6
          }}
        >
          Event milestones will appear here when they are added.
        </Text>
      </View>
    )}
  </View>
)}
      
           

       
      {/* REWARDS & RULES OPTIONS POPUP */}
      <Modal
        visible={eventInfoPopup === 'options'}
        transparent
        animationType="fade"
        onRequestClose={() => setEventInfoPopup(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.75)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 25
          }}
        >
          <View
            style={{
              width: '100%',
              backgroundColor: C.panel,
              borderRadius: 16,
              padding: 20,
              borderWidth: 1,
              borderColor: C.line
            }}
          >
            <Text
              style={{
                color: C.text,
                fontSize: 19,
                fontWeight: '800',
                textAlign: 'center',
                marginBottom: 22
              }}
            >
              Rewards & Rules
            </Text>

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity
                onPress={() => setEventInfoPopup('rules')}
                style={{
                  flex: 1,
                  backgroundColor: C.accent,
                  padding: 16,
                  borderRadius: 12,
                  alignItems: 'center'
                }}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>
                  Rules
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setEventInfoPopup('rewards')}
                style={{
                  flex: 1,
                  backgroundColor: C.accent,
                  padding: 16,
                  borderRadius: 12,
                  alignItems: 'center'
                }}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>
                  Rewards
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => setEventInfoPopup(null)}
              style={{ marginTop: 18, alignItems: 'center' }}
            >
              <Text style={{ color: C.muted, fontWeight: '700' }}>
                Close
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
                 
      {/* EVENT RULES POPUP */}
      <Modal
        visible={eventInfoPopup === 'rules'}
        transparent
        animationType="fade"
        onRequestClose={() => setEventInfoPopup('options')}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.75)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 25
          }}
        >
          <View
            style={{
              width: '100%',
              maxHeight: '75%',
              backgroundColor: C.panel,
              borderRadius: 16,
              padding: 20,
              borderWidth: 1,
              borderColor: C.line
            }}
          >
            <Text
              style={{
                color: C.text,
                fontSize: 19,
                fontWeight: '800',
                marginBottom: 18
              }}
            >
              Event Rules
            </Text>

            <ScrollView>
              <Text style={{ color: C.muted, fontSize: 14, lineHeight: 23 }}>
                {selectedOfficialEvent?.rules || 'Event rules will appear here once configured by TALKZY management.'}
              </Text>
            </ScrollView>

            <TouchableOpacity
              onPress={() => setEventInfoPopup('options')}
              style={{
                backgroundColor: C.accent,
                padding: 13,
                borderRadius: 10,
                alignItems: 'center',
                marginTop: 18
              }}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>
                Back
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

   
      {/* EVENT REWARDS POPUP */}
      <Modal
        visible={eventInfoPopup === 'rewards'}
        transparent
        animationType="fade"
        onRequestClose={() => setEventInfoPopup('options')}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.75)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 25
          }}
        >
          <View
            style={{
              width: '100%',
              maxHeight: '75%',
              backgroundColor: C.panel,
              borderRadius: 16,
              padding: 20,
              borderWidth: 1,
              borderColor: C.line
            }}
          >
            <Text
              style={{
                color: C.text,
                fontSize: 19,
                fontWeight: '800',
                marginBottom: 20
              }}
            >
              Winner Rewards
            </Text>

            {[1, 2, 3].map(rank => (
              <View
                key={rank}
                style={{
                  backgroundColor: C.panel2,
                  borderRadius: 10,
                  padding: 15,
                  marginBottom: 12
                }}
              >
                <Text
                  style={{
                    color: C.gold,
                    fontSize: 15,
                    fontWeight: '800',
                    marginBottom: 6
                  }}
                >
                  {rank === 1 ? '🥇 1st Place' :
                   rank === 2 ? '🥈 2nd Place' :
                   '🥉 3rd Place'}
                </Text>

                <Text style={{ color: C.text, fontSize: 13 }}>
                  {selectedOfficialEvent?.top_rewards?.[rank - 1]?.description ||
                    'Reward details will appear here.'}
                </Text>
              </View>
            ))}

            <TouchableOpacity
              onPress={() => setEventInfoPopup('options')}
              style={{
                backgroundColor: C.accent,
                padding: 13,
                borderRadius: 10,
                alignItems: 'center',
                marginTop: 8
              }}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>
                Back
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
                 

    </View>
  );
}


function renderMainContent() {
    if (screen === 'wallet') return renderWallet();
    if (screen === 'walletGold') return renderWalletBalance('gold');
    if (screen === 'walletDiamond') return renderWalletBalance('diamond');
    if (screen === 'walletHistory' || screen === 'walletRecharge') return <WalletScreens api={api} screen={screen} setScreen={setScreen} onBack={screen === 'wallet' ? returnFromWalletPage : () => setScreen('wallet')} supabase={supabase} userId={session?.user?.id} walletBalance={walletBalance} diamondBalance={diamondBalance} setWalletBalance={setWalletBalance} setDiamondBalance={setDiamondBalance} />;
    if (screen === 'eventManagementList') {
    return renderEventManagementList();
    }
   if (showEventPreview) {
    return renderEventPreview();
}
    if (screen === 'eventManagement') {
    return renderEventManagement();
    }
   if (screen === 'eventFront') {
    return renderEventFront();
   }
   if (screen === 'eventDetail') {
    return renderEventDetail();
   }
   if (showPosterEditor) {
    return renderPosterEditor();
   }
 if (showPosterTemplates) {
  return renderPosterTemplates();
 }
   if (showPosterOptions) {
    return renderPosterOptions();
   }

  if (showCreateRoomActivity) {
    return renderCreateRoomActivity();
  }

  if (showMySubscription) {
    return renderMySubscription();
  }

  if (showCountryRegion) {
  return renderCountryRegion();
 }
   if (showCountryRooms) {
    return renderCountryRooms();
   }
   if (screen === 'roomInterior') {
    return (
      <RoomRenderBoundary key={selectedRoom?.id || 'room'} onBack={() => setScreen('main')}>
        <RoomInteriorRender render={renderRoomInterior} />
      </RoomRenderBoundary>
    );
   }
  if (screen === 'roomCoins' || screen === 'roomSupport') {
    return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, paddingBottom: Platform.OS === 'android' ? 24 : 0 }}>
      <StatusBar barStyle="light-content" />

      <RoomRewards api={api} roomId={selectedRoom?.id} page={screen === 'roomCoins' ? 'coins' : 'support'} onBack={() => setScreen('roomSettings')} />
    </SafeAreaView>;
  }

  if (screen === 'roomSettings') {
    return renderRoomSettings();
  }

  if (screen === 'createRoom') {
    return renderCreateRoom();
  }

  if (screen === 'hotRooms') {
    return renderHotRooms();
  }

  if (screen === 'newRooms') {
    return renderNewRooms();
  }

  if (activeTab === 'Room') return renderRoom();
  if (activeTab === 'Games') return renderGames();
  if (activeTab === 'Moment') return renderMoment();
  if (activeTab === 'Message') return renderMessageContent();
  if (activeTab === 'Me') return renderProfile();

  return renderRoom();
}

  // =========================================
  // LOADING SCREEN
  // =========================================

  if (loading) {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: C.bg,
          justifyContent: 'center',
          alignItems: 'center'
        }}
      >
        <StatusBar barStyle="light-content" />

        <ActivityIndicator
          size="large"
          color={C.accent}
        />

        <Text style={{ color: C.muted, marginTop: 12 }}>
          Loading...
        </Text>
      </SafeAreaView>
    );
  }

  // =========================================
  // AUTH SCREEN
  // =========================================

  if (!session || screen === 'login') {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: C.bg,
          paddingHorizontal: 18
        }}
      >
        <StatusBar barStyle="light-content" />
        {renderAuth()}
      </SafeAreaView>
    );
  }

  // =========================================
  // PROFILE SETUP SCREEN
  // =========================================

const profileIncomplete =
  !profile ||
  !profile.display_name ||
  !profile.gender ||
  !profile.date_of_birth ||
  !profile.country ||
  !profile.language ||
  !profile.bio;

if (screen === 'profile' || profileIncomplete) {
  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: C.bg,
        paddingHorizontal: 18,
        paddingBottom: Platform.OS === 'android' ? 24 : 0
      }}
    >
      <StatusBar barStyle="light-content" />
      {renderProfileSetup()}
    </SafeAreaView>
  );
}


  // =========================================
  // DEDICATED ROOM SETTINGS SCREEN
  // =========================================

  // Render settings outside the main page ScrollView/header so the settings
  // screen is not nested in the room list and taps/navigation work reliably.
  if (screen === 'roomSettings') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0, paddingBottom: Platform.OS === 'android' ? 24 : 0 }}>
        <StatusBar barStyle="light-content" />
        {renderRoomSettings()}
      </SafeAreaView>
    );
  }

  // =========================================
  // FINAL MAIN APP
  // =========================================

  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: screen === 'roomInterior' ? 'transparent' : C.bg,
        paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0,
        paddingBottom: Platform.OS === 'android' ? 24 : 0
      }}
    >
      <StatusBar barStyle={screen === 'main' && (activeTab === 'Room' || activeTab === 'Moment' || activeTab === 'Message') ? 'dark-content' : 'light-content'} backgroundColor={screen === 'main' && activeTab === 'Room' ? '#F7F8FA' : screen === 'main' && activeTab === 'Moment' ? '#DDF9EF' : screen === 'main' && activeTab === 'Message' ? '#D9FFF0' : undefined} />
      {(screen === 'main' || screen === 'roomInterior') && giftBannerCurrent && (
        <GiftMilestoneTicker key={giftBannerCurrent.id} notification={giftBannerCurrent} />
      )}
      {greedyWinNotification && !worldLuckyBagNotification && !rocketLaunchNotification && (screen === 'main' || screen === 'roomInterior') && (
        <GreedyBigWinTicker
          key={greedyWinNotification.id}
          notification={greedyWinNotification}
        />
      )}
      {worldLuckyBagNotification && !greedyWinNotification && (screen === 'main' || screen === 'roomInterior') && (
        <WorldLuckyBagTicker
          notification={worldLuckyBagNotification}
          onPress={() => openWorldLuckyBagRoom(worldLuckyBagNotification)}
        />
      )}
      {rocketLaunchNotification && !greedyWinNotification && (
        <RocketLaunchTicker
          key={rocketLaunchNotification.id}
          notification={rocketLaunchNotification}
          onPress={() => openRocketLaunchRoom(rocketLaunchNotification)}
        />
      )}

      <View style={{ flex: 1, backgroundColor: screen === 'roomInterior' ? 'transparent' : C.bg }}>
        {screen !== 'roomInterior' && <>
          <View pointerEvents="none" style={{
            position: 'absolute', top: -95, left: -105,
            width: 250, height: 250, borderRadius: 125,
            backgroundColor: 'rgba(147,102,255,0.075)'
          }} />
          <View pointerEvents="none" style={{
            position: 'absolute', top: 170, right: -145,
            width: 245, height: 245, borderRadius: 123,
            backgroundColor: 'rgba(67,220,197,0.045)'
          }} />
        </>}

        {screen === 'roomInterior' ? (
          // Room interior stays fixed: only designated inner panels may scroll.
          <View style={{ flex: 1, minHeight: 0, backgroundColor: 'transparent' }}>
            {renderMainContent()}
          </View>
        ) : screen === 'main' && activeTab === 'Room' && (showCreateRoomActivity || showPosterOptions || showPosterTemplates || showPosterEditor) ? (
          // Route the complete activity-creation flow above the main Room tab.
          // This keeps the form and poster steps usable from Discover as well.
          <View style={{ flex: 1, minHeight: 0, backgroundColor: '#263D5C' }}>
            {renderMainContent()}
          </View>
        ) : screen === 'main' && activeTab === 'Room' && showMySubscription ? (
          // Show Activities as a full-screen page, without the app bottom navigation.
          <View style={{ flex: 1, minHeight: 0, backgroundColor: '#263D5C' }}>
            {renderMySubscription()}
          </View>
        ) : screen === 'main' && activeTab === 'Room' ? (
          <View style={{ flex: 1, minHeight: 0, backgroundColor: '#F7F8FA' }}>
            <View style={{ paddingHorizontal: 12, backgroundColor: '#E4F8F2' }}>
              {renderRoomNavigation()}
            </View>
            <ScrollView
              style={{ flex: 1, minHeight: 0, backgroundColor: '#F7F8FA' }}
              contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 2, paddingBottom: Platform.OS === 'android' ? 36 : 25, flexGrow: 1 }}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={mineRoomsRefreshing}
                  onRefresh={refreshCurrentAppContent}
                  tintColor={C.accent}
                  colors={[C.accent]}
                  progressBackgroundColor={C.panel}
                />
              }
            >
              {renderRoomContent()}
            </ScrollView>
          </View>
        ) : screen === 'main' && activeTab === 'Moment' ? (
          <View style={{ flex: 1, minHeight: 0, backgroundColor: '#FFFFFF' }}>
            {renderMomentNavigation()}
            <ScrollView style={{ flex: 1, minHeight: 0, backgroundColor: '#FFFFFF' }} contentContainerStyle={{ flexGrow: 1, paddingBottom: 18 }} keyboardShouldPersistTaps="handled" nestedScrollEnabled showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={momentLoading} onRefresh={refreshMomentFeed} tintColor="#20D9B5" colors={['#20D9B5']} />}>
              {renderMomentContent()}
            </ScrollView>
            <TouchableOpacity activeOpacity={0.88} onPress={() => setMomentComposerVisible(true)} style={{ position: 'absolute', right: 17, bottom: 82, width: 54, height: 54, borderRadius: 27, backgroundColor: '#20DCC0', alignItems: 'center', justifyContent: 'center', elevation: 9, shadowColor: '#16CDB8', shadowOpacity: 0.28, shadowRadius: 9, shadowOffset: { width: 0, height: 4 } }}>
              <Text style={{ color: '#FFFFFF', fontSize: 29, fontWeight: '500', lineHeight: 34 }}>✎</Text>
            </TouchableOpacity>
            <Modal visible={momentComposerVisible} animationType="slide" transparent onRequestClose={() => setMomentComposerVisible(false)}>
              <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.38)', justifyContent: 'flex-end' }}>
                <View style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 16, minHeight: 360 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: '#202925', fontSize: 17, fontWeight: '900' }}>Create Moment</Text><TouchableOpacity onPress={() => setMomentComposerVisible(false)}><Text style={{ color: '#7D8983', fontSize: 24 }}>×</Text></TouchableOpacity></View>
                  <TextInput value={momentDraft} onChangeText={setMomentDraft} multiline placeholder="Share your moment..." placeholderTextColor="#A0AAA5" style={{ color: '#26312C', minHeight: 105, textAlignVertical: 'top', fontSize: 14, marginTop: 15 }} />
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 34, marginTop: 4 }}>
                    {[{ name: 'Sweet memories', icon: '🌸' }, { name: 'My Falla trip', icon: '🌿' }, { name: 'Good Vibe', icon: '🌅' }, { name: 'Quotes', icon: '💬' }, { name: 'Falla game', icon: '🎮' }, { name: 'Cricket', icon: '🏏' }].map(topic => <TouchableOpacity key={topic.name} onPress={() => setMomentDraftTopic(current => current === topic.name ? '' : topic.name)} style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 14, marginRight: 7, backgroundColor: momentDraftTopic === topic.name ? '#20D9B5' : '#F0F5F2' }}><Text style={{ color: momentDraftTopic === topic.name ? '#FFFFFF' : '#6F7C75', fontSize: 10, fontWeight: '800' }}>{topic.icon} {topic.name}</Text></TouchableOpacity>)}
                  </ScrollView>
                  {!!momentMedia.length && <ScrollView horizontal style={{ maxHeight: 90 }}>{momentMedia.map(uri => <Image key={uri} source={{ uri }} style={{ width: 78, height: 78, borderRadius: 8, marginRight: 7 }} />)}</ScrollView>}
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 15 }}>
                    <TouchableOpacity onPress={chooseMomentMedia} style={{ backgroundColor: '#E7F8F1', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 9 }}><Text style={{ color: '#179F87', fontWeight: '800' }}>＋ Photos ({momentMedia.length}/4)</Text></TouchableOpacity>
                    <TouchableOpacity disabled={momentPosting} onPress={publishMoment} style={{ backgroundColor: '#20D5B5', paddingHorizontal: 22, paddingVertical: 10, borderRadius: 18, opacity: momentPosting ? 0.6 : 1 }}><Text style={{ color: '#FFFFFF', fontWeight: '900' }}>{momentPosting ? 'Posting…' : 'Post'}</Text></TouchableOpacity>
                  </View>
                </View>
              </View>
            </Modal>
            <Modal visible={momentGiftVisible} animationType="slide" transparent onRequestClose={() => setMomentGiftVisible(false)}>
              <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}>
                <View style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 17, paddingBottom: 26 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 }}>
                    <Text style={{ color: '#24312B', fontSize: 17, fontWeight: '900' }}>Send a Gift</Text>
                    <TouchableOpacity onPress={() => setMomentGiftVisible(false)}><Text style={{ color: '#84918B', fontSize: 25 }}>×</Text></TouchableOpacity>
                  </View>
                  <Text style={{ color: '#75827B', fontSize: 11, marginBottom: 12 }}>To {momentOpenPost?.author_name || 'TALKZY User'} · Wallet: {Number(walletBalance || 0).toLocaleString('en-IN')} Gold Coins</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    {[{name:'Rose',icon:'🌹'},{name:'Heart',icon:'❤️'},{name:'Diamond',icon:'💎'},{name:'Cake',icon:'🎂'},{name:'Guitar',icon:'🎸'},{name:'Crown',icon:'👑'},{name:'Car',icon:'🚗'},{name:'Gift Box',icon:'🎁'}].map(gift => (
                      <TouchableOpacity key={gift.name} onPress={() => setMomentGiftName(gift.name)} style={{ width: '23.5%', marginBottom: 9, paddingVertical: 10, borderRadius: 11, alignItems: 'center', borderWidth: 1.5, borderColor: momentGiftName === gift.name ? '#20D6B5' : '#E8EEEA', backgroundColor: momentGiftName === gift.name ? '#E9FBF5' : '#FFFFFF' }}>
                        <Text style={{ fontSize: 25 }}>{gift.icon}</Text>
                        <Text style={{ color: '#35423B', fontSize: 10, fontWeight: '800', marginTop: 4 }}>{gift.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, marginBottom: 12 }}>
                    <Text style={{ color: '#46534C', fontSize: 12, fontWeight: '700' }}>Quantity (60,000 coins each)</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <TouchableOpacity onPress={() => setMomentGiftQuantity(String(Math.max(1, Number(momentGiftQuantity || 1) - 1)))} style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: '#EEF4F0', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#26352D', fontSize: 20 }}>−</Text></TouchableOpacity>
                      <TextInput value={momentGiftQuantity} onChangeText={setMomentGiftQuantity} keyboardType="number-pad" selectTextOnFocus style={{ width: 58, textAlign: 'center', color: '#25332B', fontWeight: '900', fontSize: 14 }} />
                      <TouchableOpacity onPress={() => setMomentGiftQuantity(String(Math.min(7777, Number(momentGiftQuantity || 0) + 1)))} style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: '#EEF4F0', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#26352D', fontSize: 20 }}>+</Text></TouchableOpacity>
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 13 }}>
                    <Text style={{ color: '#6E7B74', fontSize: 12 }}>Total</Text>
                    <Text style={{ color: '#1E9E82', fontSize: 15, fontWeight: '900' }}>{(Math.max(0, Number(momentGiftQuantity) || 0) * 60000).toLocaleString('en-IN')} Gold Coins</Text>
                  </View>
                  <TouchableOpacity disabled={momentGiftSending} onPress={sendMomentGift} style={{ height: 46, borderRadius: 14, backgroundColor: momentGiftSending ? '#9ADFD0' : '#20D6B5', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '900' }}>{momentGiftSending ? 'Sending…' : 'Send Gift'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Modal>
            <Modal visible={momentImageVisible} transparent animationType="fade" onRequestClose={() => { setMomentImageVisible(false); setMomentOpenPost(null); }}>
              <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.96)', justifyContent: 'center', alignItems: 'center' }}>
                <TouchableOpacity onPress={() => { setMomentImageVisible(false); setMomentOpenPost(null); }} style={{ position: 'absolute', top: 35, right: 18, zIndex: 2, padding: 8 }}><Text style={{ color: '#FFFFFF', fontSize: 28 }}>×</Text></TouchableOpacity>
                {!!momentOpenPost?.media_urls?.[momentOpenPost?._mediaIndex || 0] && <Image source={{ uri: momentOpenPost.media_urls[momentOpenPost._mediaIndex || 0] }} resizeMode="contain" style={{ width: '100%', height: '78%' }} />}
              </View>
            </Modal>
            <Modal visible={momentCommentsVisible} animationType="slide" transparent onRequestClose={() => { setMomentOpenPost(null); setMomentCommentsVisible(false); }}>
              <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' }}><View style={{ backgroundColor: '#FFFFFF', borderTopLeftRadius: 18, borderTopRightRadius: 18, maxHeight: '72%', padding: 15 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ color: '#26312C', fontSize: 16, fontWeight: '900' }}>Comments</Text><TouchableOpacity onPress={() => { setMomentOpenPost(null); setMomentCommentsVisible(false); }}><Text style={{ fontSize: 23, color: '#89938E' }}>×</Text></TouchableOpacity></View>
                <ScrollView style={{ minHeight: 120, marginTop: 10 }}>{momentComments.map(comment => <View key={comment.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F3F2' }}><Text style={{ color: '#27332D', fontSize: 12, fontWeight: '800' }}>{comment.user_name}</Text><Text style={{ color: '#53615A', fontSize: 12, marginTop: 3 }}>{comment.body}</Text></View>)}</ScrollView>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}><TextInput value={momentCommentDraft} onChangeText={setMomentCommentDraft} placeholder="Write a comment..." placeholderTextColor="#9AA49F" style={{ flex: 1, color: '#26312C', backgroundColor: '#F2F6F3', borderRadius: 18, paddingHorizontal: 13, paddingVertical: 9 }} /><TouchableOpacity onPress={sendMomentComment} style={{ paddingHorizontal: 13 }}><Text style={{ color: '#16B99B', fontWeight: '900' }}>Send</Text></TouchableOpacity></View>
              </View></View>
            </Modal>
          </View>
        ) : screen === 'main' && activeTab === 'Message' ? (
          <View style={{ flex: 1, minHeight: 0, backgroundColor: '#FFFFFF' }}>
            {renderMessageNavigation()}
            <ScrollView
              style={{ flex: 1, minHeight: 0, backgroundColor: '#FFFFFF' }}
              contentContainerStyle={{ paddingBottom: Platform.OS === 'android' ? 12 : 8, flexGrow: 1 }}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
            >
              {renderMessageContent()}
            </ScrollView>
          </View>
        ) : screen === 'main' && activeTab === 'Games' ? (
          <View style={{ flex: 1, minHeight: 0, backgroundColor: C.bg }}>
            <View style={{ paddingHorizontal: 15 }}>
              {renderGameCoinBalance()}
            </View>
            <ScrollView
              style={{ flex: 1, minHeight: 0, backgroundColor: C.bg }}
              contentContainerStyle={{ paddingHorizontal: 15, paddingBottom: Platform.OS === 'android' ? 36 : 25, flexGrow: 1 }}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
            >
              {renderMainHeader()}
              {renderMainContent()}
            </ScrollView>
          </View>
        ) : screen === 'main' && activeTab === 'Me' ? (
          <View style={{ flex: 1, minHeight: 0, backgroundColor: '#F4F5FA' }}>
            {renderMainContent()}
          </View>
        ) : (
          <ScrollView
            style={{ flex: 1, backgroundColor: C.bg }}
            contentContainerStyle={{ paddingHorizontal: 15, paddingBottom: Platform.OS === 'android' ? 36 : 25, flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
          >
            {renderMainHeader()}
            {renderMainContent()}
          </ScrollView>
        )}
      </View>

      {/* Greedy game panels are app-level overlays so Discover can open them without entering a room. */}
      <RoyalFruitCrownPanel visible={showRoyalFruitCrown} onClose={() => setShowRoyalFruitCrown(false)} onOpenWallet={() => { setGreedyWalletReturnGame('royalFruitCrown'); setShowRoyalFruitCrown(false); setScreen('wallet'); }} api={api} walletBalance={walletBalance} />
      <DivineJackpotPanel visible={showDivineJackpot} onClose={() => setShowDivineJackpot(false)} onOpenWallet={() => { setGreedyWalletReturnGame('divineJackpot'); setShowDivineJackpot(false); setScreen('wallet'); }} api={api} walletBalance={walletBalance} />
      <Royal77Panel visible={showRoyal77} onClose={() => setShowRoyal77(false)} onOpenWallet={() => { setGreedyWalletReturnGame('royal77'); setShowRoyal77(false); setScreen('wallet'); }} api={api} walletBalance={walletBalance} />
      <Lucky777Panel visible={showLucky777} onClose={() => setShowLucky777(false)} onOpenWallet={() => { setGreedyWalletReturnGame('lucky777'); setShowLucky777(false); setScreen('wallet'); }} api={api} walletBalance={walletBalance} />
      <RubyJackpotPanel visible={showRubyJackpot} onClose={() => setShowRubyJackpot(false)} onOpenWallet={() => { setGreedyWalletReturnGame('rubyJackpot'); setShowRubyJackpot(false); setScreen('wallet'); }} api={api} walletBalance={walletBalance} />
      <Billionaire9Panel visible={showBillionaire9} onClose={() => setShowBillionaire9(false)} onOpenWallet={() => { setGreedyWalletReturnGame('billionaire9'); setShowBillionaire9(false); setScreen('wallet'); }} api={api} walletBalance={walletBalance} />
      <RocketRushPanel visible={showRocketRush} onClose={() => setShowRocketRush(false)} onOpenWallet={() => { setGreedyWalletReturnGame('rocketRush'); setShowRocketRush(false); setScreen('wallet'); }} balance={walletBalance} api={api} />
      <ThreePattiPanel visible={showThreePatti} onClose={() => setShowThreePatti(false)} onOpenWallet={() => { setGreedyWalletReturnGame('threePatti'); setShowThreePatti(false); setScreen('wallet'); }} balance={walletBalance} api={api} />
      <LuckyElephantPanel visible={showLuckyElephant} onClose={() => setShowLuckyElephant(false)} onOpenWallet={() => { setGreedyWalletReturnGame('luckyElephant'); setShowLuckyElephant(false); setScreen('wallet'); }} api={api} walletBalance={walletBalance} />
      <JungleKingdomPanel visible={showJungleKingdom} onClose={() => setShowJungleKingdom(false)} onOpenWallet={() => { setGreedyWalletReturnGame('jungleKingdom'); setShowJungleKingdom(false); setScreen('wallet'); }} api={api} walletBalance={walletBalance} />

                 {/* DRAGGABLE FLOATING MINI ROOM */}
      {isRoomMinimized && selectedRoom && screen !== 'roomInterior' && (
        <View
          {...miniRoomPanResponder.panHandlers}
          style={{
            position: 'absolute',
            left: miniRoomPosition.x,
            top: miniRoomPosition.y,
            width: 60,
            height: 60,
            zIndex: 1000,
            elevation: 12
          }}
        >
          <TouchableOpacity
            onPress={() => {
              setIsRoomMinimized(false);
              if (selectedRoom?.id) {
                loadRoomMicSeats(selectedRoom.id);
              }
              setScreen('roomInterior');
            }}
            activeOpacity={0.85}
            style={{
              width: 60,
              height: 60,
              borderRadius: 8,
              overflow: 'hidden',
              backgroundColor: C.card,
              borderWidth: 1,
              borderColor: C.line,
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {selectedRoom.room_dp_url ? (
              <Image
                source={{ uri: selectedRoom.room_dp_url }}
                style={{ width: 60, height: 60 }}
                resizeMode="cover"
              />
            ) : (
              <Text style={{ fontSize: 28 }}>🎙️</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={exitCurrentRoom}
            activeOpacity={0.8}
            hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}
            style={{
              position: 'absolute',
              top: -7,
              right: -7,
              width: 22,
              height: 22,
              borderRadius: 11,
              backgroundColor: '#FF5B5B',
              borderWidth: 2,
              borderColor: C.bg,
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 2,
              elevation: 4
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 14, lineHeight: 16, fontWeight: '900' }}>×</Text>
          </TouchableOpacity>
        </View>
      )}

      {!['roomInterior', 'roomSettings', 'roomCoins', 'roomSupport', 'createRoom', 'hotRooms', 'newRooms', 'eventDetail', 'eventManagement', 'eventManagementList', 'wallet', 'walletGold', 'walletDiamond', 'walletHistory', 'walletRecharge'].includes(screen) &&
        !showEventPreview &&
        !showCountryRooms &&
        !showCountryRegion &&
        !showMySubscription &&
        !showCreateRoomActivity &&
        !showPosterOptions &&
        !showPosterTemplates &&
        !showPosterEditor &&
        !(screen === 'main' && activeTab === 'Me' && mePage !== 'home') &&
        renderBottomNavigation()}


{/* =========================================
    ROOM DETAILS POPUP
========================================= */}

<Modal visible={showRoomSearch} animationType="slide" onRequestClose={()=>setShowRoomSearch(false)}>
  <SafeAreaView style={{flex:1,backgroundColor:'#F7F8FA'}}>
    <View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:12,paddingVertical:9,backgroundColor:'#FFFFFF'}}>
      <View style={{flex:1,flexDirection:'row',alignItems:'center',backgroundColor:'#F1F3F5',borderRadius:20,paddingHorizontal:12,height:38}}>
        <Text style={{color:'#A4ADB4',fontSize:18,marginRight:6}}>⌕</Text>
        <TextInput value={roomSearchQuery} onChangeText={setRoomSearchQuery} onSubmitEditing={()=>runRoomSearch()} returnKeyType="search" placeholder="Search for rooms or users" placeholderTextColor="#B0B7BD" autoCapitalize="none" style={{flex:1,color:'#20252B',fontSize:12,paddingVertical:0}}/>
        {!!roomSearchQuery&&<TouchableOpacity onPress={()=>{setRoomSearchQuery('');setRoomSearchResults([]);setRoomUserSearchResults([]);}}><Text style={{color:'#7E8992',fontSize:17}}>×</Text></TouchableOpacity>}
      </View>
      <TouchableOpacity onPress={()=>setShowRoomSearch(false)} style={{paddingLeft:12,paddingVertical:8}}><Text style={{color:'#353D44',fontSize:14}}>Cancel</Text></TouchableOpacity>
    </View>
    <View style={{flexDirection:'row',backgroundColor:'#FFFFFF',borderBottomWidth:1,borderBottomColor:'#E8EAED'}}>
      {['Room','User'].map(item=><TouchableOpacity key={item} onPress={()=>{setRoomSearchType(item);setRoomSearchResults([]);setRoomUserSearchResults([]);if(roomSearchQuery.trim())runRoomSearch(roomSearchQuery,item);else if(item==='User')loadSuggestedRoomUsers();}} style={{flex:1,alignItems:'center',paddingVertical:11}}>
        <Text style={{color:roomSearchType===item?'#20252B':'#929AA2',fontSize:15,fontWeight:roomSearchType===item?'900':'500'}}>{item}</Text>
        {roomSearchType===item&&<View style={{width:24,height:3,borderRadius:3,backgroundColor:'#20C99A',marginTop:5}}/>}
      </TouchableOpacity>)}
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal:13,paddingTop:14,paddingBottom:25}}>
      {roomSearchLoading&&<ActivityIndicator color="#20B99A" style={{marginVertical:16}}/>}
      {!roomSearchQuery.trim()?<>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
          <Text style={{color:'#8A9299',fontSize:14}}>History</Text>
          <TouchableOpacity accessibilityLabel="Clear search history" onPress={()=>{setRoomSearchHistory([]);if(session?.user?.id)AsyncStorage.removeItem(`talkzy-room-search-history:${session.user.id}`).catch(()=>{});}}><Text style={{color:'#89929A',fontSize:18}}>▤</Text></TouchableOpacity>
        </View>
        <View style={{flexDirection:'row',flexWrap:'wrap',marginBottom:20}}>
          {roomSearchHistory.map((item,index)=><TouchableOpacity key={item+index} onPress={()=>selectRoomSearchHistory(item)} style={{backgroundColor:'#E8E9EC',borderRadius:20,paddingHorizontal:15,paddingVertical:9,marginRight:7,marginBottom:9}}><Text style={{color:'#737B83',fontSize:12}}>{item}</Text></TouchableOpacity>)}
        </View>
        {roomSearchType==='Room'?<>
          <Text style={{color:'#8A9299',fontSize:14,marginBottom:10}}>You may like</Text>
          {rooms.slice(0,8).map(room=><TouchableOpacity key={room.id} onPress={()=>{setShowRoomSearch(false);if(room.room_type==='locked'){setJoinTargetRoom(room);setJoinMode('tourist');setJoinPassword('');setShowJoinPassword(true);}else submitRoomVisit(room,'');}} style={{flexDirection:'row',alignItems:'center',backgroundColor:'#FFFFFF',borderRadius:8,padding:8,marginBottom:7}}>
            {room.room_dp_url?<Image source={{uri:room.room_dp_url}} style={{width:42,height:42,borderRadius:8,marginRight:10}}/>:<View style={{width:42,height:42,borderRadius:8,marginRight:10,backgroundColor:'#E1F7F2',alignItems:'center',justifyContent:'center'}}><Text>🏠</Text></View>}
            <View style={{flex:1}}><Text numberOfLines={1} style={{color:'#30363C',fontSize:12,fontWeight:'800'}}>{room.room_name}</Text><Text style={{color:'#929AA2',fontSize:10,marginTop:3}}>{room.country_name||'TALKZY Room'}</Text></View>
          </TouchableOpacity>)}
        </>:<>
          <Text style={{color:'#8A9299',fontSize:14,marginBottom:10}}>People you might want to know</Text>
          {suggestedRoomUsers.map(user=><View key={user.id} style={{flexDirection:'row',alignItems:'center',paddingVertical:9}}>
            {user.avatar_url?<Image source={{uri:user.avatar_url}} style={{width:42,height:42,borderRadius:21,marginRight:10}}/>:<View style={{width:42,height:42,borderRadius:21,marginRight:10,backgroundColor:'#E5F4F0',alignItems:'center',justifyContent:'center'}}><Text>👤</Text></View>}
            <View style={{flex:1}}><Text style={{color:'#4B535A',fontSize:12,fontWeight:'700'}}>{user.display_name||'TALKZY User'}</Text><Text style={{color:'#A1A8AE',fontSize:10,marginTop:3}}>TALKZY ID: {user.talkzy_id||'—'}</Text></View>
          </View>)}
        </>}
      </>:roomSearchType==='Room'?(
        roomSearchResults.length?roomSearchResults.map(room=><TouchableOpacity key={room.id} onPress={()=>{setShowRoomSearch(false);if(room.room_type==='locked'){setJoinTargetRoom(room);setJoinMode('tourist');setJoinPassword('');setShowJoinPassword(true);}else submitRoomVisit(room,'');}} style={{flexDirection:'row',alignItems:'center',backgroundColor:'#FFFFFF',borderRadius:8,padding:9,marginBottom:7}}>
          {room.room_dp_url?<Image source={{uri:room.room_dp_url}} style={{width:42,height:42,borderRadius:8,marginRight:10}}/>:<View style={{width:42,height:42,borderRadius:8,marginRight:10,backgroundColor:'#E1F7F2',alignItems:'center',justifyContent:'center'}}><Text>🏠</Text></View>}
          <View style={{flex:1}}><Text style={{color:'#30363C',fontSize:12,fontWeight:'800'}}>{room.room_name}</Text><Text style={{color:'#929AA2',fontSize:10,marginTop:3}}>ID: {room.room_talkzy_id||'—'}</Text></View>
        </TouchableOpacity>):!roomSearchLoading?<Text style={{color:'#929AA2',fontSize:11,textAlign:'center',padding:24}}>No rooms found.</Text>:null
      ):roomUserSearchResults.length?roomUserSearchResults.map(user=><View key={user.id} style={{flexDirection:'row',alignItems:'center',paddingVertical:9}}>
        {user.avatar_url?<Image source={{uri:user.avatar_url}} style={{width:42,height:42,borderRadius:21,marginRight:10}}/>:<View style={{width:42,height:42,borderRadius:21,marginRight:10,backgroundColor:'#E5F4F0',alignItems:'center',justifyContent:'center'}}><Text>👤</Text></View>}
        <View style={{flex:1}}><Text style={{color:'#4B535A',fontSize:12,fontWeight:'700'}}>{user.display_name||'TALKZY User'}</Text><Text style={{color:'#A1A8AE',fontSize:10,marginTop:3}}>TALKZY ID: {user.talkzy_id||'—'}</Text></View>
      </View>):!roomSearchLoading?<Text style={{color:'#929AA2',fontSize:11,textAlign:'center',padding:24}}>No users found.</Text>:null}
    </ScrollView>
  </SafeAreaView>
</Modal>

<Modal
  visible={roomDetailsVisible}
  transparent
  animationType="fade"
  onRequestClose={() => setRoomDetailsVisible(false)}
>
  <View
    style={{
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.80)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 15
    }}
  >
    <View
      style={{
        width: '100%',
        maxHeight: '85%',
        backgroundColor: C.panel,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: C.line,
        overflow: 'hidden'
      }}
    >
      {/* POPUP HEADER */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 16,
          borderBottomWidth: 1,
          borderBottomColor: C.line
        }}
      >
        <Text
          style={{
            color: C.text,
            fontSize: 19,
            fontWeight: '900',
            flex: 1
          }}
        >
          Room Details
        </Text>

        <TouchableOpacity
          onPress={() => setRoomDetailsVisible(false)}
          style={{ padding: 5 }}
        >
          <Text style={{ color: C.muted, fontSize: 23 }}>
            ✕
          </Text>
        </TouchableOpacity>
      </View>

      {/* THREE TABS */}
      <View
        style={{
          flexDirection: 'row',
          paddingHorizontal: 8,
          paddingVertical: 10,
          borderBottomWidth: 1,
          borderBottomColor: C.line
        }}
      >
        {['Information', 'Members', 'Activity'].map(tab => (
          <TouchableOpacity
            key={tab}
            onPress={() => { setRoomDetailsTab(tab); if (tab === 'Activity') loadRoomActivities(roomDetails?.id); }}
            style={{
              flex: 1,
              alignItems: 'center',
              paddingVertical: 11,
              marginHorizontal: 3,
              borderRadius: 9,
              backgroundColor:
                roomDetailsTab === tab
                  ? C.accent
                  : C.panel2
            }}
          >
            <Text
              style={{
                color: C.text,
                fontSize: 12,
                fontWeight: '900'
              }}
            >
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={{ maxHeight: 480 }}
        contentContainerStyle={{ padding: 16 }}
        keyboardShouldPersistTaps="handled"
      >
        {roomDetails && (
          <>
            {/* INFORMATION TAB */}
            {roomDetailsTab === 'Information' && (
              <View>
                {/* ROOM IDENTITY HEADER: DP left, aligned details right */}
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 13,
                    marginBottom: 14,
                    borderRadius: 16,
                    backgroundColor: '#101A31',
                    borderWidth: 1,
                    borderColor: '#354466'
                  }}
                >
                  {roomDetails.room_dp_url ? (
                    <Image
                      source={{ uri: roomDetails.room_dp_url }}
                      style={{
                        width: 76,
                        height: 76,
                        borderRadius: 18,
                        marginRight: 13,
                        backgroundColor: C.panel2
                      }}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={{
                        width: 76,
                        height: 76,
                        borderRadius: 18,
                        marginRight: 13,
                        backgroundColor: '#252044',
                        borderWidth: 1,
                        borderColor: C.accent,
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Text style={{ fontSize: 30 }}>🏠</Text>
                    </View>
                  )}
                  <View style={{ flex: 1, minWidth: 0, justifyContent: 'center' }}>
                    <Text
                      numberOfLines={2}
                      ellipsizeMode="tail"
                      style={{
                        color: C.text,
                        fontSize: 18,
                        fontWeight: '900',
                        lineHeight: 22
                      }}
                    >
                      {roomDetails.room_name || 'Room'}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={{
                        color: C.muted,
                        fontSize: 12,
                        marginTop: 6
                      }}
                    >
                      🌍 {roomDetails.country_name || 'Country not set'}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={{
                        color: C.teal,
                        fontSize: 11,
                        fontWeight: '800',
                        marginTop: 5
                      }}
                    >
                      Room ID: {roomDetails.room_talkzy_id || '—'}
                    </Text>
                  </View>
                </View>

                <View
                  style={{
                    backgroundColor: C.panel2,
                    padding: 14,
                    borderRadius: 12,
                    marginBottom: 12
                  }}
                >
                  <Text style={{ color: C.muted, fontSize: 11 }}>
                    FAMILY
                  </Text>
                  <Text
                    style={{
                      color: C.text,
                      fontSize: 15,
                      fontWeight: '800',
                      marginTop: 5
                    }}
                  >
                    {roomDetails.family_name ||
                      roomDetails.family?.name ||
                      'Not assigned'}
                  </Text>
                </View>

                <View
                  style={{
                    backgroundColor: C.panel2,
                    padding: 14,
                    borderRadius: 12,
                    marginBottom: 12
                  }}
                >
                  <Image
                    source={[require('./assets/lv 0.png'), require('./assets/lv 1.png'), require('./assets/lv 2.png'), require('./assets/lv 3.png'), require('./assets/lv 4.png'), require('./assets/lv 5.png'), require('./assets/lv 6.png')][Math.max(0, Math.min(6, Number(roomDetails.room_level ?? roomDetails.level ?? 0) || 0))]}
                    style={{ width: 76, height: 48, marginTop: 5 }}
                    resizeMode="contain"
                  />
                </View>

                <View
                  style={{
                    backgroundColor: C.panel2,
                    padding: 14,
                    borderRadius: 12,
                    marginBottom: 12
                  }}
                >
                  <Text style={{ color: C.muted, fontSize: 11 }}>
                    ANNOUNCEMENT
                  </Text>
                  <Text
                    style={{
                      color: C.text,
                      fontSize: 13,
                      marginTop: 8,
                      lineHeight: 21
                    }}
                  >
                    {roomDetails.announcement || roomDetails.description ||
                      'No announcement available.'}
                  </Text>
                </View>


                {roomDetails.owner_id === session?.user?.id ? (
                  <TouchableOpacity
                    onPress={() => {
                      setRoomDetailsVisible(false);
                      openRoomSettings(roomDetails, true);
                    }}
                    activeOpacity={0.85}
                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#5B45C7', paddingVertical: 13, borderRadius: 13, marginTop: 16 }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>⚙️  Settings</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={{ marginTop: 16, gap: 10 }}>
                    {roomRelationship.isAdmin && (
                      <TouchableOpacity
                        onPress={() => {
                          setRoomDetailsVisible(false);
                          openRoomSettings(roomDetails, true);
                        }}
                        activeOpacity={0.85}
                        style={{ minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#5B45C7' }}
                      >
                        <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>🛡️  Admin Room Management</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      disabled={roomActionLoading || roomRelationshipLoading || joiningRoom}
                      onPress={() => roomRelationship.isMember || roomRelationship.isAdmin
                        ? unjoinRoomFromDetails(roomDetails)
                        : joinRoomFromDetails(roomDetails)}
                      activeOpacity={0.85}
                      style={{ minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: roomRelationship.isMember || roomRelationship.isAdmin ? '#5A2636' : '#276B58', opacity: roomActionLoading || roomRelationshipLoading ? 0.65 : 1 }}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>
                        {roomActionLoading || joiningRoom ? 'Please wait…' : roomRelationshipLoading ? 'Loading…' : roomRelationship.isMember || roomRelationship.isAdmin ? 'Unjoin' : 'Join'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      disabled={roomActionLoading || roomRelationshipLoading || joiningRoom}
                      onPress={() => toggleRoomDetailsFollow(roomDetails)}
                      activeOpacity={0.85}
                      style={{ minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#34466F', opacity: roomActionLoading || roomRelationshipLoading ? 0.65 : 1 }}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '900' }}>
                        {roomRelationshipLoading ? 'Loading…' : roomRelationship.isFollowing ? 'Unfollow' : 'Follow'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {/* MEMBERS TAB */}
            {roomDetailsTab === 'Members' && (
              <View>
                <Text style={{ color: C.text, fontWeight: '900', marginBottom: 10 }}>
                  Room Members ({roomDetailMembers.filter(member => !member.is_visitor).length})
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line, borderRadius: 11, paddingHorizontal: 12, marginBottom: 12 }}>
                  <Text style={{ color: C.muted, fontSize: 15, marginRight: 8 }}>⌕</Text>
                  <TextInput
                    value={memberSearch}
                    onChangeText={setMemberSearch}
                    placeholder="Search by TALKZY User ID"
                    placeholderTextColor={C.muted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="default"
                    returnKeyType="search"
                    style={{ flex: 1, color: C.text, fontSize: 13, paddingVertical: 11 }}
                  />
                  {!!memberSearch && (
                    <TouchableOpacity onPress={() => setMemberSearch('')} hitSlop={8}>
                      <Text style={{ color: C.accent, fontWeight: '800', padding: 4 }}>Clear</Text>
                    </TouchableOpacity>
                  )}
                </View>
                {loadingRoomDetailMembers ? (
                  <ActivityIndicator color={C.accent} />
                ) : roomDetailMembers.filter(member => !member.is_visitor).length === 0 ? (
                  <Text style={{ color: C.muted, marginTop: 8 }}>
                    No members have joined this room yet.
                  </Text>
                ) : roomDetailMembers
                  .filter(member => !member.is_visitor && (!memberSearch.trim() || String(member.talkzy_id || '').toLowerCase().includes(memberSearch.trim().toLowerCase())))
                  .length === 0 ? (
                    <Text style={{ color: C.muted, marginTop: 8 }}>
                      No joined member found with TALKZY ID "{memberSearch.trim()}".
                    </Text>
                  ) : roomDetailMembers
                  .filter(member => !member.is_visitor && (!memberSearch.trim() || String(member.talkzy_id || '').toLowerCase().includes(memberSearch.trim().toLowerCase())))
                  .map(member => (
                    <View key={member.user_id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
                      {member.avatar_url ? <Image source={{ uri: member.avatar_url }} style={{ width: 44, height: 44, borderRadius: 22, marginRight: 8 }} /> : <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.panel2, marginRight: 8, alignItems: 'center', justifyContent: 'center' }}><Text>👤</Text></View>}
                      <Image
                        source={member.user_id === roomDetails?.owner_id
                          ? require('./assets/owner.png')
                          : member.is_admin
                            ? require('./assets/admin.png')
                            : require('./assets/member.png')}
                        style={{ width: 20, height: 20, marginRight: 6 }}
                        resizeMode="contain"
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: C.text, fontSize: 13, fontWeight: '800' }}>{member.display_name || 'TALKZY User'}</Text>
                      </View>
                    </View>
                  ))}
              </View>
            )}

            {/* ACTIVITY TAB */}
            {roomDetailsTab === 'Activity' && (
              <View>
                {loadingRoomActivities ? <ActivityIndicator color={C.accent} /> :
                  roomActivities.length === 0 ? <Text style={{ color: C.muted, marginTop: 8 }}>No published room activities yet.</Text> : (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                      {roomActivities.map(activity => {
                        const activityDate = activity.starts_at || activity.published_at || activity.created_at;
                        const displayDate = activityDate && !Number.isNaN(Date.parse(activityDate))
                          ? new Date(activityDate).toLocaleDateString()
                          : '';
                        return (
                          <TouchableOpacity key={activity.id} activeOpacity={0.85} onPress={() => openRoomActivityDetails(activity)} style={{ width: '48%', backgroundColor: C.panel2, borderRadius: 12, padding: 8, marginBottom: 12 }}>
                            {activity.poster_url
                              ? <Image source={{ uri: activity.poster_url }} style={{ width: '100%', aspectRatio: 1, borderRadius: 9 }} resizeMode="cover" />
                              : <View style={{ width: '100%', aspectRatio: 1, borderRadius: 9, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 34 }}>🎉</Text></View>}
                            {!!displayDate && <Text style={{ color: C.muted, fontSize: 10, marginTop: 7 }}>{displayDate}</Text>}
                            <Text numberOfLines={2} style={{ color: C.text, fontWeight: '900', fontSize: 12, marginTop: 4 }}>{activity.title}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  </View>
</Modal>
                   

      <Modal visible={roomActivityDetailsVisible} transparent animationType="slide" onRequestClose={() => setRoomActivityDetailsVisible(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'flex-end' }}>
          <View style={{ height: '92%', backgroundColor: C.bg, borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: C.line }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <TouchableOpacity onPress={() => setRoomActivityDetailsVisible(false)} style={{ paddingRight: 14 }}><Text style={{ color: C.text, fontSize: 24 }}>‹</Text></TouchableOpacity>
              <Text style={{ color: C.text, fontSize: 18, fontWeight: '900' }}>Activity details</Text>
            </View>
            {roomActivityDetailsLoading ? <ActivityIndicator color={C.accent} style={{ marginTop: 30 }} /> : (
              <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 28 }}>
                {roomActivityDetails?.poster_url ? <Image source={{ uri: roomActivityDetails.poster_url }} style={{ width: '100%', height: 190, borderRadius: 15 }} resizeMode="cover" /> : <View style={{ height: 150, borderRadius: 15, backgroundColor: C.panel2, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 52 }}>🎉</Text></View>}
                <Text style={{ color: C.text, fontSize: 21, fontWeight: '900', marginTop: 15 }}>{roomActivityDetails?.title || 'Activity'}</Text>
                {!!roomActivityDetails?.description && <Text style={{ color: C.muted, fontSize: 13, lineHeight: 20, marginTop: 9 }}>{roomActivityDetails.description}</Text>}
                <View style={{ backgroundColor: C.panel, borderRadius: 14, padding: 13, marginTop: 14 }}>
                  <Text style={{ color: C.gold, fontWeight: '900', fontSize: 12 }}>EVENT DATE & TIME</Text>
                  <Text style={{ color: C.text, marginTop: 6 }}>{roomActivityDetails?.starts_at ? new Date(roomActivityDetails.starts_at).toLocaleString() : 'Not scheduled'}</Text>
                  {!!roomActivityDetails?.ends_at && <Text style={{ color: C.muted, marginTop: 4 }}>Ends: {new Date(roomActivityDetails.ends_at).toLocaleString()}</Text>}
                </View>
                <View style={{ backgroundColor: C.panel, borderRadius: 14, padding: 13, marginTop: 12 }}>
                  <Text style={{ color: C.text, fontWeight: '900' }}>Hosting Room</Text>
                  <Text style={{ color: C.muted, marginTop: 5 }}>{roomActivityDetailsData?.hosting_room?.room_name || selectedRoom?.room_name || 'Room'}</Text>
                  <Text style={{ color: C.muted, fontSize: 11, marginTop: 3 }}>Room ID: {roomActivityDetailsData?.hosting_room?.room_number || selectedRoom?.room_number || '—'}</Text>
                  <TouchableOpacity onPress={() => { const host=roomDetails; setRoomActivityDetailsVisible(false); setRoomDetailsVisible(false); if(host?.id){ if(host.room_type==='locked'){setJoinTargetRoom(host);setJoinMode('tourist');setJoinPassword('');setShowJoinPassword(true);} else {submitRoomVisit(host,'');} } }} style={{ alignSelf: 'flex-start', backgroundColor: C.accent, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 9, marginTop: 10 }}><Text style={{ color: '#FFFFFF', fontWeight: '900' }}>GO</Text></TouchableOpacity>
                </View>
                <Text style={{ color: C.text, fontSize: 15, fontWeight: '900', marginTop: 18 }}>Invited Guests ({roomActivityDetailsData?.invited_guests?.length || 0})</Text>
                {(roomActivityDetailsData?.invited_guests || []).length ? roomActivityDetailsData.invited_guests.map(guest => (
                  <View key={guest.user_id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
                    {guest.avatar_url ? <Image source={{ uri: guest.avatar_url }} style={{ width: 34, height: 34, borderRadius: 17 }} /> : <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.panel2 }} />}
                    <View style={{ marginLeft: 10, flex: 1 }}><Text style={{ color: C.text, fontWeight: '800' }}>{guest.display_name || 'User'}</Text><Text style={{ color: C.muted, fontSize: 10 }}>TALKZY ID: {guest.talkzy_id || '—'}</Text></View>
                  </View>
                )) : <Text style={{ color: C.muted, marginTop: 7 }}>No guests invited yet.</Text>}
                {roomActivityDetailsData?.can_manage && roomActivityDetailsData?.can_edit && <View style={{ marginTop:10,padding:12,backgroundColor:C.panel,borderRadius:12 }}>
                  <Text style={{ color:C.text,fontWeight:'900',marginBottom:8 }}>Manage invited guests</Text>
                  {(roomDetailMembers||[]).filter(member=>member.user_id!==session?.user?.id).map(member=>{
                    const uid=member.user_id||member.id;
                    const checked=roomActivityInviteIds.includes(uid);
                    return <TouchableOpacity key={uid} onPress={()=>setRoomActivityInviteIds(current=>checked?current.filter(id=>id!==uid):[...current,uid])} style={{ flexDirection:'row',alignItems:'center',paddingVertical:7 }}>
                      <Text style={{ color:checked?C.gold:C.muted,width:24 }}>{checked?'☑':'□'}</Text>
                      <Text style={{ color:C.text,flex:1,fontSize:12 }}>{member.display_name||'User'} · {member.talkzy_id||'—'}</Text>
                    </TouchableOpacity>;
                  })}
                  <TouchableOpacity disabled={roomActivityInviteSaving} onPress={saveRoomActivityInvites} style={{ backgroundColor:C.accent,padding:10,borderRadius:9,alignItems:'center',marginTop:8 }}><Text style={{ color:'#FFFFFF',fontWeight:'900' }}>{roomActivityInviteSaving?'Saving...':'Save Guest List'}</Text></TouchableOpacity>
                </View>}
                {roomActivityDetailsData?.can_edit && <TouchableOpacity onPress={editRoomActivity} style={{ backgroundColor:C.panel2,padding:12,borderRadius:10,alignItems:'center',marginTop:12 }}><Text style={{ color:C.text,fontWeight:'900' }}>Edit Activity</Text></TouchableOpacity>}
                {roomActivityDetailsData?.activity?.starts_at && Date.parse(roomActivityDetailsData.activity.starts_at)>Date.now() && <View style={{ backgroundColor:C.panel,borderRadius:13,padding:12,marginTop:16 }}>
                  <Text style={{ color:C.text,fontWeight:'900',marginBottom:9 }}>Contribute to this event</Text>
                  <View style={{ flexDirection:'row',flexWrap:'wrap',gap:7 }}>{['Rose','Heart','Diamond','Cake','Guitar','Crown','Car','Gift Box'].map(gift=><TouchableOpacity key={gift} onPress={()=>setRoomActivityGift(gift)} style={{ paddingHorizontal:10,paddingVertical:7,borderRadius:9,backgroundColor:roomActivityGift===gift?C.accent:C.panel2 }}><Text style={{ color:C.text,fontSize:11,fontWeight:'800' }}>{gift}</Text></TouchableOpacity>)}</View>
                  <TextInput value={roomActivityGiftQuantity} onChangeText={setRoomActivityGiftQuantity} keyboardType="number-pad" placeholder="Quantity" placeholderTextColor={C.muted} style={{ color:C.text,backgroundColor:C.bg,borderRadius:9,padding:10,marginTop:9 }} />
                  <TouchableOpacity onPress={sendRoomActivityContribution} style={{ backgroundColor:C.accent,padding:11,borderRadius:10,alignItems:'center',marginTop:9 }}><Text style={{ color:'#FFFFFF',fontWeight:'900' }}>Send Event Gift · 20 coins each</Text></TouchableOpacity>
                </View>}
                <Text style={{ color: C.text, fontSize: 15, fontWeight: '900', marginTop: 18 }}>Activity Ranking</Text>
                {(roomActivityDetailsData?.ranking || []).length ? roomActivityDetailsData.ranking.map(person => (
                  <View key={person.user_id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: C.line }}>
                    <Text style={{ color: C.gold, width: 25, fontWeight: '900' }}>#{person.rank}</Text>
                    {person.avatar_url ? <Image source={{ uri: person.avatar_url }} style={{ width: 36, height: 36, borderRadius: 18 }} /> : <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.panel2 }} />}
                    <View style={{ marginLeft: 9, flex: 1 }}><Text style={{ color: C.text, fontWeight: '800' }}>{person.display_name}</Text><Text style={{ color: C.muted, fontSize: 10 }}>TALKZY ID: {person.talkzy_id || '—'}</Text></View>
                    <Text style={{ color: C.gold, fontWeight: '900' }}>{Number(person.total_coins || 0).toLocaleString()} 🪙</Text>
                  </View>
                )) : <Text style={{ color: C.muted, marginTop: 7 }}>No event contributions yet.</Text>}
                {roomActivityDetailsData?.can_end && <TouchableOpacity onPress={() => endRoomActivity(roomActivityDetails?.id)} style={{ backgroundColor: '#54233A', borderColor: C.danger, borderWidth: 1, borderRadius: 13, padding: 14, alignItems: 'center', marginTop: 22 }}><Text style={{ color: '#FFFFFF', fontWeight: '900' }}>End</Text></TouchableOpacity>}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <Modal
  visible={showCreateRoomPasswordPopup}
  transparent
  animationType="fade"
  onRequestClose={() => setShowCreateRoomPasswordPopup(false)}
>
  <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.78)', justifyContent: 'center', padding: 22 }}>
    <View style={{ backgroundColor: C.panel, padding: 20, borderRadius: 18, borderWidth: 1, borderColor: C.gold }}>
      <Text style={{ color: C.text, fontSize: 20, fontWeight: '900', textAlign: 'center', marginBottom: 18 }}>
        Room password
      </Text>
      <TextInput
        value={roomPassword}
        onChangeText={setRoomPassword}
        placeholder="Enter room password"
        placeholderTextColor={C.muted}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        style={{ color: C.text, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 14, marginBottom: 18 }}
      />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            setRoomType('public');
            setRoomPassword('');
            setShowCreateRoomPasswordPopup(false);
          }}
          style={{ flex: 1, minHeight: 46, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: C.panel2, borderWidth: 1, borderColor: C.line }}
        >
          <Text style={{ color: C.text, fontSize: 13, fontWeight: '900' }}>Unlock</Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            const trimmedPassword = roomPassword.trim();
            if (!trimmedPassword) {
              Alert.alert('Password required', 'Enter a password before locking the room.');
              return;
            }
            if (trimmedPassword.length < 4 || trimmedPassword.length > 64) {
              Alert.alert('Invalid password', 'Room password must be between 4 and 64 characters.');
              return;
            }
            setRoomPassword(trimmedPassword);
            setRoomType('locked');
            setShowCreateRoomPasswordPopup(false);
          }}
          style={{ flex: 1, minHeight: 46, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: C.accent, borderWidth: 1, borderColor: C.gold }}
        >
          <Text style={{ color: '#17120A', fontSize: 13, fontWeight: '900' }}>Lock</Text>
        </TouchableOpacity>
      </View>
    </View>
  </View>
</Modal>

<Modal
  visible={showJoinPassword}
  transparent
  animationType="fade"
  onRequestClose={() => {
    setShowJoinPassword(false);
    setJoinPassword('');
    setJoinTargetRoom(null);
  }}
>
  <View
    style={{
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.75)',
      justifyContent: 'center',
      padding: 22
    }}
  >
    <View
      style={{
        backgroundColor: C.panel,
        padding: 22,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: C.gold
      }}
    >
      <Text
        style={{
          color: C.text,
          fontSize: 21,
          fontWeight: '900',
          textAlign: 'center',
          marginBottom: 10
        }}
      >
        🔒 Private Room
      </Text>

      <Text
        style={{
          color: C.muted,
          textAlign: 'center',
          marginBottom: 18
        }}
      >
        Enter the password to {joinMode === 'tourist' ? 'visit' : 'join'}
        {joinTargetRoom
          ? ` ${joinTargetRoom.room_name}`
          : ' this room'}.
      </Text>

      <TextInput
        value={joinPassword}
        onChangeText={setJoinPassword}
        placeholder="Enter room password"
        placeholderTextColor={C.muted}
        secureTextEntry
        autoCapitalize="none"
        style={{
          color: C.text,
          backgroundColor: C.bg,
          borderWidth: 1,
          borderColor: C.gold,
          borderRadius: 12,
          padding: 14,
          marginBottom: 18
        }}
      />

      <Button
        title={joiningRoom ? 'Please wait...' : joinMode === 'tourist' ? 'Visit as Tourist' : 'Join as Member'}
        onPress={() => joinMode === 'tourist' ? submitRoomVisit(joinTargetRoom, joinPassword) : submitRoomJoin(joinTargetRoom, joinPassword)}
        disabled={joiningRoom || !joinPassword.trim()}
      />

      <Button
        title="Visit as Tourist"
        secondary
        onPress={() => setJoinMode('tourist')}
        disabled={joiningRoom || joinMode === 'tourist'}
      />

      <Button
        title="Cancel"
        secondary
        onPress={() => {
          setShowJoinPassword(false);
          setJoinPassword('');
          setJoinTargetRoom(null);
        }}
      />
    </View>
  </View>
</Modal>
      
          </SafeAreaView>
  );

  function exitCurrentRoom(skipServerCleanup = false, leaveClearedAt = null) {
    const roomId = selectedRoom?.id || null;
    const userId = session?.user?.id || 'unknown';

    // Ignore rapid duplicate taps for the same room.
    if (roomId && roomExitInProgressRef.current[roomId]) return;
    if (roomId) roomExitInProgressRef.current[roomId] = true;

    // Immediately and synchronously leave the room UI. No network/storage wait
    // is allowed to block navigation.
    setShowRoomMenu(false);
    setShowRoomTools(false);
    setShowRoomGiftPanel(false);
    setShowRoomThemeMenu(false);
    setShowRoomUsers(false);
    setShowRoomMessageMenu(false);
    setShowRoomInfo(false);
    setRoomDetailsVisible(false);
    setRoomDetails(null);
    setShowMicControlPopup(false);
    setMicControlSeat(null);
    setShowLuckyBagPopup(false);
    setLuckyBagHistoryView(false);
    setShowYoutubePanel(false);
    setShowYoutubePicker(false);
    setYoutubePickedItem(null);
    setYoutubeSelectedVideo(null);
    setYoutubePreviewVideoId(null);
    setYoutubeUrlInput('');
    setYoutubeSearchQuery('');
    setShowMusicPanel(false);
    setMusicMinimized(false);
    setShowRoomActivityComposer(false);
    setShowCreateRoomActivity(false);
    setActivitySelectedRoom(null);
    setShowPosterOptions(false);
    setShowPosterTemplates(false);
    setShowPosterEditor(false);
    setShowMicCountPicker(false);
    setShowJoinPassword(false);
    setRoomChatText('');
    setMicGame(null);
    setRoomSettingsSubpage(null);
    setIsOnMic(false);
    setMyMicSeat(null);
    setIsMicMuted(false);
    setIsRoomMinimized(false);
    setIsRoomTourist(false);
    setMicSeats([]);
    setRoomPresence([]);
    setRoomChatMessages([]);
    roomChatActiveRoomIdRef.current = null;
    ++roomChatLoadVersionRef.current;
    ++micSeatActionVersionRef.current;
    setShowRoomChatComposer(false);
    setSelectedRoom(null);
    ++micSeatLoadVersionRef.current;
    setActiveTab('Room');
    setScreen('main');

    // Durable chat cutoff + server leave are best-effort background cleanup.
    if (roomId) {
      const cutoff = Math.max(Date.now(), leaveClearedAt ? new Date(leaveClearedAt).getTime() || 0 : 0);
      roomChatLocalCutoffRef.current[roomId] = cutoff;
      const cutoffKey = `talkzy-room-chat-cutoff:${userId}:${roomId}`;

      const cleanup = (async () => {
        try {
          await AsyncStorage.setItem(cutoffKey, String(cutoff));
        } catch (error) {
          console.log('Room exit cutoff save error:', error?.message || error);
        }

        if (!skipServerCleanup) {
          try {
            await waitForMicSeatActions();
            const response = await api(`/api/rooms/${roomId}/presence/leave`, { method: 'POST' });
            const serverCutoff = response?.clearedAt ? new Date(response.clearedAt).getTime() : 0;
            const finalCutoff = Math.max(cutoff, serverCutoff || 0);
            roomChatLocalCutoffRef.current[roomId] = finalCutoff;
            try {
              await AsyncStorage.setItem(cutoffKey, String(finalCutoff));
            } catch (error) {
              console.log('Room exit cutoff update error:', error?.message || error);
            }
          } catch (error) {
            console.log('Room exit server cleanup error:', error?.message || error);
          }
        }
      })();

      roomLeaveCleanupRef.current[roomId] = cleanup;
      cleanup.finally(() => {
        if (roomLeaveCleanupRef.current[roomId] === cleanup) {
          delete roomLeaveCleanupRef.current[roomId];
        }
        // Release the duplicate-tap guard even if the server is unavailable.
        delete roomExitInProgressRef.current[roomId];
      });
    }
  }

  // Return from Room Setting to the exact screen that opened it. When it was
  // opened from the room information popup, restore that popup as well.
  function returnFromRoomSettings() {
    const reopenRoomInfo = roomSettingsReturnToRoomInfo === true;
    // Room Information is a modal hosted by the room interior. Restore that
    // exact host screen explicitly instead of relying on a previously inferred
    // screen value.
    const targetScreen = reopenRoomInfo ? 'roomInterior' : (roomSettingsReturnScreen || 'main');
    setScreen(targetScreen);
    setRoomDetailsVisible(reopenRoomInfo);
    setRoomSettingsReturnToRoomInfo(false);
  }

  function openGreedyGame(game, closeGreedyMenu = false) {
    if (!game?.available) return;
    if (closeGreedyMenu) setShowGreedyMenu(false);
    if (game.key === 'fruitcrown') setShowRoyalFruitCrown(true);
    else if (game.key === 'divinejackpot') setShowDivineJackpot(true);
    else if (game.key === 'elephant') setShowLuckyElephant(true);
    else if (game.key === 'jungle') setShowJungleKingdom(true);
    else if (game.key === 'royal77') setShowRoyal77(true);
    else if (game.key === 'ruby') setShowRubyJackpot(true);
    else if (game.key === 'billionaire9') setShowBillionaire9(true);
    else if (game.key === 'lucky777') setShowLucky777(true);
    else if (game.key === 'rocketrush') setShowRocketRush(true);
    else if (game.key === 'threepatti') setShowThreePatti(true);
  }

  async function openRoomSettings(room, returnToRoomInfo = false) {
    if (!room?.id || !session?.user?.id) return;
    // Capture the navigation origin before any asynchronous permission lookup.
    // The Room Information action must always return to its modal in the room.
    setRoomSettingsReturnScreen(returnToRoomInfo ? 'roomInterior' : (screen === 'roomInterior' ? 'roomInterior' : 'main'));
    setRoomSettingsReturnToRoomInfo(returnToRoomInfo === true);
    const isOwner = room.owner_id === session.user.id;
    let isAdmin = false;
    if (!isOwner) {
      try {
        const relationship = await api(`/api/rooms/${room.id}/relationship`);
        isAdmin = relationship?.isAdmin === true;
      } catch {}
    }
    if (!isOwner && !isAdmin) {
      return Alert.alert('Room Management', 'Only this room’s owner or current administrators can open room management.');
    }
    setRoomSettingsAdminMode(!isOwner);
    const requestVersion = ++roomSettingsLoadVersionRef.current;
    const requestUserId = session.user.id;
    const isCurrentRequest = () =>
      roomSettingsLoadVersionRef.current === requestVersion &&
      activeUserIdRef.current === requestUserId &&
      selectedRoomIdRef.current === room.id;

    // Open immediately with the room card data so the settings screen never
    // appears blank while the latest settings are being fetched.
    const initialRoom = {
      ...room,
      room_name: room.room_name || room.name || '',
      description: room.description || room.announcement || '',
      room_dp_url: room.room_dp_url || room.roomDpUrl || null
    };
    setSelectedRoom(initialRoom);
    setRoomSettingsSubpage(null);
    setRoomSettingName(initialRoom.room_name);
    setRoomSettingAnnouncement(initialRoom.description);
    setRoomSettingDp(initialRoom.room_dp_url);
    setRoomSettingsPassword('');
    setRoomSettingsType(initialRoom.room_type || 'public');
    setTouristsOnMic(true);
    setTouristsSendText(true);
    setTouristsSendPic(false);
    setRoomGameStartPermissions({"29":"owner_admins_only","Ludo":"owner_admins_only","Carrom":"owner_admins_only","Playcards – Breez":"owner_admins_only","UNO":"owner_admins_only","Monster Crush":"owner_admins_only","Truth and Dare":"owner_admins_only","Snakes and Ladders":"owner_admins_only","Jackaroo":"owner_admins_only","Brainstorm":"owner_admins_only"});
    setRoomGamePermissionPopup(null);
    setScreen('roomSettings');
    if (!isOwner) {
      try {
        const result = await api(`/api/rooms/${room.id}/members`);
        if (roomSettingsLoadVersionRef.current !== requestVersion) return;
        setRoomSettingMembers(result.members || []);
        setRoomSettingsSubpage('members');
      } catch (e) {
        Alert.alert('Room Management', e.message || 'Could not load room members.');
      }
      return;
    }

    try {
      const result = await api(`/api/rooms/${room.id}/settings`);
      if (!isCurrentRequest()) return;
      const latestRoom = {
        ...initialRoom,
        ...(result.room || {}),
        room_name: result.room?.room_name || initialRoom.room_name || 'Your Room',
        description: result.room?.description ?? initialRoom.description,
        room_dp_url: result.room?.room_dp_url ?? initialRoom.room_dp_url
      };
      setSelectedRoom(latestRoom);
      setTouristsOnMic(result.settings?.tourists_on_mic !== false);
      setTouristsSendText(result.settings?.tourists_send_text !== false);
      setTouristsSendPic(result.settings?.tourists_send_pic === true);
      setRoomGameStartPermissions({ ...{"29":"owner_admins_only","Ludo":"owner_admins_only","Carrom":"owner_admins_only","Playcards – Breez":"owner_admins_only","UNO":"owner_admins_only","Monster Crush":"owner_admins_only","Truth and Dare":"owner_admins_only","Snakes and Ladders":"owner_admins_only","Jackaroo":"owner_admins_only","Brainstorm":"owner_admins_only"}, ...(result.settings?.game_start_permissions || {}) });
      setRoomSettingName(latestRoom.room_name);
      setRoomSettingAnnouncement(latestRoom.description || '');
      setRoomSettingDp(latestRoom.room_dp_url || null);
      setRoomSettingsType(latestRoom.room_type || 'public');
    } catch (e) {
      if (isCurrentRequest()) Alert.alert('Room Settings', e.message || 'Could not load room settings. You can still view the room details already loaded.');
    }
  }

  async function updateRoomPasswordSetting(nextType) {
    if (!selectedRoom?.id || selectedRoom.owner_id !== session?.user?.id) return;
    const password = roomSettingsPassword.trim();
    if (nextType === 'locked' && (password.length < 4 || password.length > 64)) {
      return Alert.alert('Password required', 'Enter a password between 4 and 64 characters to lock this room.');
    }
    try {
      setRoomSettingSaving(true);
      const payload = nextType === 'locked'
        ? { roomType: 'locked', password }
        : { roomType: 'public' };
      const result = await api(`/api/rooms/${selectedRoom.id}/settings`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      setRoomSettingsType(result.room?.room_type || nextType);
      setSelectedRoom(old => ({ ...old, ...result.room }));
      setRoomDetails(old => old?.id === selectedRoom.id ? { ...old, ...result.room, announcement: result.room.description } : old);
      setRoomSettingsPassword('');
      setShowRoomSettingsPasswordPopup(false);
      await Promise.all([loadMyRooms(), loadPublicRooms()]);
      Alert.alert(nextType === 'locked' ? 'Room locked' : 'Room unlocked', nextType === 'locked' ? 'A password is now required to enter this room.' : 'This room is now public and no password is required.');
    } catch (e) {
      Alert.alert('Password update failed', e.message || 'Could not update room password.');
    } finally {
      setRoomSettingSaving(false);
    }
  }

  async function saveRoomSettings() {
    if (!selectedRoom?.id || selectedRoom.owner_id !== session?.user?.id) return;
    if (!roomSettingName.trim()) return Alert.alert('Room name required', 'Enter a room name.');
    try {
      setRoomSettingSaving(true);
      let roomDpUrl = roomSettingDp;
      if (roomDpUrl && !roomDpUrl.startsWith('http')) {
        const response = await fetch(roomDpUrl);
        const bytes = await response.arrayBuffer();
        const path = `${session.user.id}/rooms/${selectedRoom.id}/${Date.now()}.jpg`;
        const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: 'image/jpeg', upsert: true });
        if (error) throw error;
        roomDpUrl = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      }
      const result = await api(`/api/rooms/${selectedRoom.id}/settings`, {
        method: 'PATCH',
        body: JSON.stringify({ roomName: roomSettingName.trim(), announcement: roomSettingAnnouncement, roomDpUrl,
          roomType: roomSettingsType, password: roomSettingsPassword || undefined,
          touristsOnMic, touristsSendText, touristsSendPic, gameStartPermissions: roomGameStartPermissions })
      });
      setSelectedRoom(old => ({ ...old, ...result.room }));
      setRoomDetails(old => old?.id === selectedRoom.id ? { ...old, ...result.room, announcement: result.room.description } : old);
      setRoomSettingDp(result.room.room_dp_url || null); setRoomSettingsPassword('');
      await Promise.all([loadMyRooms(), loadPublicRooms()]);
      Alert.alert('Saved', 'Your room settings have been updated.');
    } catch (e) { Alert.alert('Save failed', e.message); }
    finally { setRoomSettingSaving(false); }
  }

  async function loadRoomSettingsSubpage(page) {
    setRoomSettingsSubpage(page);
    try {
      const suffix = page === 'admins' ? 'admins' : page === 'kicklist' ? 'kicklist' : 'members';
      const result = await api(`/api/rooms/${selectedRoom.id}/${suffix}`);
      if (page === 'admins') setRoomSettingAdmins(result.admins || []);
      else if (page === 'kicklist') setRoomSettingKicked(result.kicked || []);
      else setRoomSettingMembers(result.members || []);
    } catch (e) { Alert.alert('Room Management', e.message); }
  }

  async function addRoomAdmin(userId) {
    try {
      await api(`/api/rooms/${selectedRoom.id}/admins`, { method: 'POST', body: JSON.stringify({ userId }) });
      Alert.alert('Administrator added', 'This member is now a room administrator.');
      await loadRoomSettingsSubpage('admins');
    } catch (e) { Alert.alert('Could not add administrator', e.message); }
  }

  async function chooseRoomActivityPoster() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return Alert.alert('Permission required', 'Allow photo access to choose an activity poster.');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [16, 9], quality: 0.85 });
    if (!result.canceled && result.assets?.[0]?.uri) setRoomActivityPoster(result.assets[0].uri);
  }

  async function createAndPublishRoomActivity() {
    const roomActivityRoomId = selectedRoom?.id || roomDetails?.id;
    if (!roomActivityRoomId) return Alert.alert('Activity', 'Open the hosting room information first.');
    if (!roomActivityTitle.trim()) return Alert.alert('Title required', 'Enter an activity title.');
    try {
      setRoomActivitySaving(true);
      let posterUrl = roomActivityPoster;
      if (posterUrl && !posterUrl.startsWith('http')) {
        const response = await fetch(posterUrl);
        const bytes = await response.arrayBuffer();
        const path = `${session.user.id}/rooms/${roomActivityRoomId}/activities/${Date.now()}.jpg`;
        const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: 'image/jpeg', upsert: true });
        if (error) throw error;
        posterUrl = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      }
      const payload = { title: roomActivityTitle.trim(), description: roomActivityDescription, posterUrl,
        startsAt: roomActivityStartsAt.trim() ? new Date(roomActivityStartsAt).toISOString() : null,
        endsAt: roomActivityEndsAt.trim() ? new Date(roomActivityEndsAt).toISOString() : null };
      if ((roomActivityStartsAt.trim() && Number.isNaN(Date.parse(roomActivityStartsAt))) || (roomActivityEndsAt.trim() && Number.isNaN(Date.parse(roomActivityEndsAt)))) throw new Error('Enter a valid date and time.');
      if (roomActivityEditingId) {
        await api(`/api/rooms/${roomActivityRoomId}/activities/${roomActivityEditingId}`, { method: 'PATCH', body: JSON.stringify(payload) });
      } else {
        const created = await api(`/api/rooms/${roomActivityRoomId}/activities`, { method: 'POST', body: JSON.stringify(payload) });
        await api(`/api/rooms/${roomActivityRoomId}/activities/${created.activity.id}/publish`, { method: 'POST' });
      }
      setShowRoomActivityComposer(false); setRoomActivityTitle(''); setRoomActivityDescription(''); setRoomActivityPoster(null); setRoomActivityStartsAt(''); setRoomActivityEndsAt(''); setRoomActivityEditingId(null);
      await loadRoomActivities(roomActivityRoomId);
      Alert.alert(roomActivityEditingId ? 'Updated' : 'Published', roomActivityEditingId ? 'Your activity was updated.' : 'Your room activity is now visible to room members.');
    } catch (e) { Alert.alert('Activity error', e.message); }
    finally { setRoomActivitySaving(false); }
  }

  async function removeRoomAdmin(userId) {
    try { await api(`/api/rooms/${selectedRoom.id}/admins/${userId}`, { method: 'DELETE' }); setRoomSettingAdmins(items => items.filter(x => x.user_id !== userId)); }
    catch (e) { Alert.alert('Admin List', e.message); }
  }
  async function unkickRoomMember(userId) {
    try { await api(`/api/rooms/${selectedRoom.id}/kicklist/${userId}`, { method: 'DELETE' }); setRoomSettingKicked(items => items.filter(x => x.user_id !== userId)); }
    catch (e) { Alert.alert('Kick List', e.message); }
  }
  async function toggleRoomChatBan(item) {
    if (!selectedRoom?.id || !item?.user_id || item.is_admin) return;
    const nextBanned = !item.is_chat_banned;
    const action = async () => {
      try {
        await api(`/api/rooms/${selectedRoom.id}/chat-bans/${item.user_id}`, {
          method: nextBanned ? 'POST' : 'DELETE'
        });
        setRoomSettingMembers(items => items.map(row => row.user_id === item.user_id
          ? { ...row, is_chat_banned: nextBanned } : row));
        Alert.alert(nextBanned ? 'Room chat banned' : 'Chat ban removed',
          nextBanned
            ? 'This user can remain in the room and use voice/music, but cannot send messages in this room.'
            : 'This user can send messages in this room again.');
      } catch (e) { Alert.alert('Room Chat Moderation', e.message || 'Could not update chat ban.'); }
    };
    Alert.alert(nextBanned ? 'Chat-ban this user?' : 'Remove chat ban?',
      nextBanned
        ? 'They will stay in the room and keep voice/mic access, but cannot send room chat messages.'
        : 'They will be able to send room chat messages again.',
      [{ text: 'Cancel', style: 'cancel' }, { text: nextBanned ? 'Chat Ban' : 'Unban', style: nextBanned ? 'destructive' : 'default', onPress: action }]);
  }
  async function kickRoomMember(userId) {
    Alert.alert('Kick member?', 'This member will be removed and blocked from rejoining until unblocked from the Kick List.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Kick', style: 'destructive', onPress: async () => {
        try { await api(`/api/rooms/${selectedRoom.id}/members/${userId}/kick`, { method: 'POST' }); setRoomSettingMembers(items => items.filter(x => x.user_id !== userId)); }
        catch (e) { Alert.alert('Kick failed', e.message); }
      }}
    ]);
  }
  async function openRoomActivityDetails(activity) {
    const activityRoomId = selectedRoom?.id || roomDetails?.id;
    if (!activityRoomId || !activity?.id) return;
    setRoomActivityDetails(activity); setRoomActivityDetailsData(null);
    setRoomActivityDetailsVisible(true); setRoomActivityDetailsLoading(true);
    try {
      const result = await api(`/api/rooms/${activityRoomId}/activities/${activity.id}/details`);
      setRoomActivityDetailsData(result); setRoomActivityInviteIds((result.invited_guests||[]).map(g=>g.user_id));
    } catch (error) { Alert.alert('Activity', error.message || 'Could not load activity details.'); }
    finally { setRoomActivityDetailsLoading(false); }
  }

  async function editRoomActivity() {
    const activity=roomActivityDetails;
    if(!activity || !roomActivityDetailsData?.can_edit) return;
    setRoomActivityEditingId(activity.id);
    setRoomActivityTitle(activity.title||'');
    setRoomActivityDescription(activity.description||'');
    setRoomActivityPoster(activity.poster_url||null);
    setRoomActivityStartsAt(activity.starts_at ? new Date(activity.starts_at).toISOString().slice(0,16).replace('T',' ') : '');
    setRoomActivityEndsAt(activity.ends_at ? new Date(activity.ends_at).toISOString().slice(0,16).replace('T',' ') : '');
    setRoomActivityDetailsVisible(false);
    setShowRoomActivityComposer(true);
  }

  async function saveRoomActivityInvites() {
    const roomId=selectedRoom?.id||roomDetails?.id;
    if(!roomId||!roomActivityDetails?.id) return;
    try {
      setRoomActivityInviteSaving(true);
      await api(`/api/rooms/${roomId}/activities/${roomActivityDetails.id}/invites`,{method:'PUT',body:JSON.stringify({userIds:roomActivityInviteIds})});
      const result=await api(`/api/rooms/${roomId}/activities/${roomActivityDetails.id}/details`);
      setRoomActivityDetailsData(result);
      Alert.alert('Invitations saved','The invited guest list has been updated.');
    } catch(e){Alert.alert('Invitations',e.message||'Could not save invitations.');}
    finally{setRoomActivityInviteSaving(false);}
  }

  async function sendRoomActivityContribution() {
    const roomId=selectedRoom?.id||roomDetails?.id;
    if(!roomId||!roomActivityDetails?.id) return;
    const quantity=Math.max(1,Math.min(7777,parseInt(roomActivityGiftQuantity,10)||1));
    try {
      const result=await api(`/api/rooms/${roomId}/activities/${roomActivityDetails.id}/contribute`,{method:'POST',body:JSON.stringify({giftName:roomActivityGift,quantity})});
      const data=await api(`/api/rooms/${roomId}/activities/${roomActivityDetails.id}/details`);
      setRoomActivityDetailsData(data);
      Alert.alert('Contribution sent',`${Number(result.total_coins||quantity*20).toLocaleString()} coins contributed to this event.`);
    } catch(e){Alert.alert('Contribution',e.message||'Could not send contribution.');}
  }

  async function endRoomActivity(activityId) {
    const activityRoomId = selectedRoom?.id || roomDetails?.id;
    if (!activityRoomId || !activityId) return;
    Alert.alert('End activity?', 'This activity can only be ended before its scheduled start.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'End activity', style: 'destructive', onPress: async () => {
        try {
          await api(`/api/rooms/${activityRoomId}/activities/${activityId}/end`, { method: 'POST' });
          setRoomActivityDetailsVisible(false); await loadRoomActivities(activityRoomId);
        } catch (error) { Alert.alert('Activity', error.message); }
      }}
    ]);
  }

async function completeRoomActivity(activityId) {
    try {
      await api(`/api/rooms/${selectedRoom.id}/activities/${activityId}/complete`, { method: 'POST' });
      await loadRoomActivities(selectedRoom.id);
    } catch (e) { Alert.alert('Activity', e.message); }
  }

  async function loadRoomActivities(roomId) {
    if (!roomId) return;
    const requestVersion = ++roomActivityLoadVersionRef.current;
    const isCurrentRequest = () =>
      roomActivityLoadVersionRef.current === requestVersion &&
      (roomDetailsIdRef.current === roomId || selectedRoomIdRef.current === roomId);
    setLoadingRoomActivities(true);
    try {
      const result = await api(`/api/rooms/${roomId}/activities`);
      if (isCurrentRequest()) setRoomActivities(result.activities || []);
    } catch (e) {
      if (isCurrentRequest()) { setRoomActivities([]); console.log('Room activities:', e.message); }
    } finally {
      if (roomActivityLoadVersionRef.current === requestVersion) setLoadingRoomActivities(false);
    }
  }
}
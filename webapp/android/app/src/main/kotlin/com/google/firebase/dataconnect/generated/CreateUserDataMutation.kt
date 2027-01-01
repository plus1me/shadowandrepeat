
@file:Suppress(
  "KotlinRedundantDiagnosticSuppress",
  "PropertyName",
  "MayBeConstant",
  "RedundantVisibilityModifier",
  "RedundantCompanionReference",
  "RemoveEmptyClassBody",
  "SpellCheckingInspection",
  "unused",
)

package com.google.firebase.dataconnect.generated



public interface CreateUserDataMutation :
    com.google.firebase.dataconnect.generated.GeneratedMutation<
      ExampleConnector,
      CreateUserDataMutation.Data,
      Unit
    >
{
  

  
    @kotlinx.serialization.Serializable
  public data class Data(
  
    val user_insert: UserKey,
  
    val wordList_insert: WordListKey,
  
    val word_insert: WordKey,
  
    val userProgress_insert: UserProgressKey,
  
    val listItem_insert: ListItemKey,
  
  ) {
    
    
  }
  

  public companion object {
    public val operationName: String = "CreateUserData"

    public val dataDeserializer: kotlinx.serialization.DeserializationStrategy<Data> =
      kotlinx.serialization.serializer()

    public val variablesSerializer: kotlinx.serialization.SerializationStrategy<Unit> =
      kotlinx.serialization.serializer()
  }
}

public fun CreateUserDataMutation.ref(
  
): com.google.firebase.dataconnect.MutationRef<
    CreateUserDataMutation.Data,
    Unit
  > =
  ref(
    
      Unit
    
  )

public suspend fun CreateUserDataMutation.execute(

  

  ): com.google.firebase.dataconnect.MutationResult<
    CreateUserDataMutation.Data,
    Unit
  > =
  ref(
    
  ).execute()


